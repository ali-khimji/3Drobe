from dataclasses import dataclass
from pathlib import Path
import json
import time


@dataclass
class ScanConfig:
    scan_id: str
    images_dir: Path
    scale_type: str  # "aruco", "credit_card", "ruler"
    output_dir: Path


@dataclass
class ScanResult:
    scan_id: str
    status: str            # "success" or "error"
    mesh_path: str | None
    measurements_path: str | None
    message: str


def run_dummy_pipeline(config: ScanConfig) -> ScanResult:
    """
    Temporary fake pipeline.

    Later you'll replace this with:
      - COLMAP call
      - scale computation
      - SMPL fitting
      - real measurement extraction
    """
    # create the output directory if needed
    config.output_dir.mkdir(parents=True, exist_ok=True)

    print(f"[pipeline] Starting dummy pipeline for scan {config.scan_id}...")
    print(f"[pipeline] Images dir: {config.images_dir}")
    print(f"[pipeline] Scale type: {config.scale_type}")

    # simulate processing time
    time.sleep(2)

    # -----------------------------
    #  FAKE MESH OUTPUT
    # -----------------------------
    mesh_path = config.output_dir / f"{config.scan_id}_mesh.obj"
    mesh_path.write_text(
        "# fake OBJ mesh file - replace with real photogrammetry output\n"
    )

    # -----------------------------
    #  FAKE MEASUREMENTS OUTPUT
    # -----------------------------
    measurements = {
        "scanId": config.scan_id,
        "scaleType": config.scale_type,
        "height_cm": 175.0,
        "chest_cm": 95.0,
        "waist_cm": 80.0,
        "hips_cm": 96.0,
        "notes": "Dummy values for now - replace with real pipeline.",
    }

    measurements_path = config.output_dir / f"{config.scan_id}_measurements.json"
    measurements_path.write_text(json.dumps(measurements, indent=2))

    print(f"[pipeline] Wrote dummy mesh to: {mesh_path}")
    print(f"[pipeline] Wrote measurements to: {measurements_path}")

    return ScanResult(
        scan_id=config.scan_id,
        status="success",
        mesh_path=str(mesh_path),
        measurements_path=str(measurements_path),
        message="Dummy pipeline completed successfully.",
    )
