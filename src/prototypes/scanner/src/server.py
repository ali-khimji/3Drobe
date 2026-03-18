"""HTTP server wrapper for the 3Drobe scanner pipeline."""

import json
import os
import shutil
import threading
import time
import traceback
from pathlib import Path
from typing import Dict, List, Optional

import requests
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from .pipeline.pipeline import ScanConfig, run_full_pipeline
from .s3_utils import (
    delete_scan_images,
    download_scan_images,
    get_s3_client,
    upload_results,
)

ENV_PATH = Path(__file__).resolve().parents[1] / ".env"


def _load_local_env(env_path: Path) -> None:
    if not env_path.exists():
        return

    try:
        from dotenv import load_dotenv

        load_dotenv(env_path)
        return
    except ImportError:
        pass

    for raw_line in env_path.read_text().splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key:
            os.environ.setdefault(key, value)


_load_local_env(ENV_PATH)

app = FastAPI(title="3Drobe Scanner Service")

# Track active jobs to prevent duplicate processing
_active_jobs: Dict[str, str] = {}
_lock = threading.Lock()


class ProcessRequest(BaseModel):
    scan_id: str
    user_id: str
    image_keys: List[str]
    user_height_cm: float
    s3_bucket: str
    callback_url: str
    webhook_secret: str
    seg_backend: str = "sam2"


@app.get("/health")
async def health():
    return {"status": "ok", "gpu_available": _check_gpu()}


@app.post("/process", status_code=202)
async def process_scan(req: ProcessRequest):
    """Accept a scan processing job. Returns 202 immediately, processes in background."""
    with _lock:
        if req.scan_id in _active_jobs:
            raise HTTPException(
                status_code=409,
                detail=f"Scan {req.scan_id} is already being processed",
            )
        _active_jobs[req.scan_id] = "processing"

    # Start processing in background thread
    thread = threading.Thread(
        target=_process_scan_background,
        args=(req,),
        daemon=True,
    )
    thread.start()

    return {
        "accepted": True,
        "scan_id": req.scan_id,
        "message": "Processing started",
    }


def _process_scan_background(req: ProcessRequest):
    """Background worker: download images, run pipeline, upload results, call webhook."""
    scan_id = req.scan_id
    work_dir = Path(f"/tmp/scans/{scan_id}")
    images_dir = work_dir / "images"
    output_dir = work_dir / "outputs"

    try:
        # 1. Download images from S3
        print(f"[server] Downloading {len(req.image_keys)} images for scan {scan_id}")
        s3 = get_s3_client()
        download_scan_images(s3, req.s3_bucket, req.image_keys, images_dir)

        # 2. Run the pipeline
        print(f"[server] Starting pipeline for scan {scan_id}")
        config = ScanConfig(
            scan_id=scan_id,
            images_dir=images_dir,
            scale_type="aruco",
            output_dir=output_dir,
            user_height_cm=req.user_height_cm,
            seg_backend=req.seg_backend,
        )
        result = run_full_pipeline(config)

        # 3. Read the results JSON for measurements
        results_json_path = output_dir / f"{scan_id}_results.json"
        results_data = {}
        if results_json_path.exists():
            results_data = json.loads(results_json_path.read_text())

        body_model_status = (
            (results_data.get("body_model_fit") or {}).get("status")
            if results_data
            else None
        )
        if body_model_status and body_model_status != "success":
            raise RuntimeError(f"Body model fitting failed with status: {body_model_status}")

        # 4. Resolve generated body mesh and optional fitted suit artifacts.
        body_mesh_path = output_dir / f"{scan_id}_mesh_normalized.obj"
        if not body_mesh_path.exists():
            body_mesh_path = output_dir / f"{scan_id}_mesh.obj"

        if not body_mesh_path.exists():
            raise FileNotFoundError(
                f"No mesh file found for scan {scan_id} in {output_dir}"
            )
        fitted_suit_path = output_dir / f"{scan_id}_suit_fitted.glb"
        if not fitted_suit_path.exists():
            fitted_suit_path = None

        s3_keys = upload_results(
            s3,
            req.s3_bucket,
            scan_id,
            req.user_id,
            body_mesh_path=body_mesh_path,
            results_path=results_json_path,
            fitted_suit_path=fitted_suit_path,
        )

        # 5. Build webhook callback payload
        callback_payload = {
            "scan_id": scan_id,
            "status": "completed",
            # `mesh_s3_key` is retained for legacy backend compatibility.
            "mesh_s3_key": s3_keys["mesh_s3_key"],
            "body_mesh_s3_key": s3_keys.get("body_mesh_s3_key"),
            "results_s3_key": s3_keys["results_s3_key"],
            "images_deleted": False,
            "measurements_mm": results_data.get("requested_measurements_mm"),
            "fit_meta": results_data.get("fit_meta"),
            "processing_results": {
                "status": results_data.get("status"),
                "seg_backend": results_data.get("seg_backend"),
                "num_frames": results_data.get("num_frames"),
                "segmented_frames": results_data.get("segmented_frames"),
                "frames_with_bbox": results_data.get("frames_with_bbox"),
                "scan_quality": results_data.get("scan_quality"),
                "scale_estimation": results_data.get("scale_estimation"),
                "view_selection": results_data.get("view_selection"),
            },
        }
        # Avoid sending explicit nulls for optional keys because backend DTO expects strings.
        fitted_suit_key = s3_keys.get("fitted_suit_s3_key")
        if fitted_suit_key:
            callback_payload["fitted_suit_s3_key"] = fitted_suit_key

        # 6. Send webhook callback to backend
        _send_callback(req.callback_url, req.webhook_secret, callback_payload)

        # 7. Delete source images from S3 (only after successful webhook delivery)
        try:
            deleted = delete_scan_images(s3, req.s3_bucket, req.image_keys)
            print(
                f"[server] Cleaned up {deleted} source images from S3 for scan {scan_id}"
            )
        except Exception as del_err:
            # Non-fatal: scan is already completed, just log the warning
            print(
                f"[server] WARNING: Failed to delete source images for scan {scan_id}: {del_err}"
            )

    except Exception as e:
        print(f"[server] ERROR processing scan {scan_id}: {e}")
        traceback.print_exc()

        # Send failure callback
        failure_payload = {
            "scan_id": scan_id,
            "status": "failed",
            "error_message": str(e),
            "images_deleted": False,
        }
        try:
            _send_callback(req.callback_url, req.webhook_secret, failure_payload)
        except Exception as cb_err:
            print(f"[server] CRITICAL: Failed to send failure callback: {cb_err}")

    finally:
        with _lock:
            _active_jobs.pop(scan_id, None)
        # Cleanup local temp files
        shutil.rmtree(work_dir, ignore_errors=True)


def _send_callback(
    callback_url: str,
    webhook_secret: str,
    payload: dict,
    max_retries: int = 3,
):
    """Send webhook callback with retry logic and exponential backoff."""
    for attempt in range(max_retries):
        try:
            response = requests.post(
                callback_url,
                json=payload,
                headers={
                    "Content-Type": "application/json",
                    "x-webhook-secret": webhook_secret,
                },
                timeout=10,
            )
            if response.status_code == 200:
                print(
                    f"[server] Callback sent successfully for scan {payload['scan_id']}"
                )
                return
            else:
                print(
                    f"[server] Callback attempt {attempt + 1} failed: "
                    f"HTTP {response.status_code}"
                )
        except Exception as e:
            print(f"[server] Callback attempt {attempt + 1} error: {e}")

        if attempt < max_retries - 1:
            wait = 2**attempt  # 1s, 2s, 4s
            time.sleep(wait)

    raise RuntimeError(f"Failed to send callback after {max_retries} attempts")


def _check_gpu() -> bool:
    try:
        import torch

        return torch.cuda.is_available()
    except ImportError:
        return False


if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("SCANNER_PORT", "8000"))
    uvicorn.run(app, host="0.0.0.0", port=port)
