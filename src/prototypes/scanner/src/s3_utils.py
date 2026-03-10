"""S3 utilities for downloading scan images and uploading results."""

import os
from pathlib import Path
from typing import Dict, List

import boto3


def get_s3_client():
    """Create S3 client using environment variables."""
    access_key = os.environ.get("AWS_ACCESS_KEY_ID")
    secret_key = os.environ.get("AWS_SECRET_ACCESS_KEY")
    region = os.environ.get("AWS_REGION", "us-east-2")

    if not access_key or not secret_key:
        raise RuntimeError(
            "Missing AWS credentials in environment: AWS_ACCESS_KEY_ID and/or AWS_SECRET_ACCESS_KEY"
        )

    return boto3.client(
        "s3",
        aws_access_key_id=access_key,
        aws_secret_access_key=secret_key,
        region_name=region,
    )


def download_scan_images(
    s3_client,
    bucket: str,
    image_keys: List[str],
    local_dir: Path,
) -> Path:
    """Download all scan images from S3 to a local directory.

    Returns the local directory path.
    """
    local_dir.mkdir(parents=True, exist_ok=True)

    for i, key in enumerate(image_keys):
        local_path = local_dir / f"{str(i).zfill(4)}.jpg"
        print(f"[s3] Downloading {key} -> {local_path}")
        s3_client.download_file(bucket, key, str(local_path))

    print(f"[s3] Downloaded {len(image_keys)} images to {local_dir}")
    return local_dir


def upload_results(
    s3_client,
    bucket: str,
    scan_id: str,
    user_id: str,
    body_mesh_path: Path,
    results_path: Path,
    fitted_suit_path: Path | None = None,
) -> Dict[str, str]:
    """Upload body mesh, optional fitted suit, and results JSON to S3.

    Returns dict with legacy mesh key plus explicit body/suit keys.
    """
    # Keep legacy mesh key name for backward compatibility with existing backend fields.
    body_mesh_ext = body_mesh_path.suffix.lower() or ".obj"
    body_mesh_key = f"scans/{user_id}/{scan_id}/body_mesh{body_mesh_ext}"
    mesh_key = body_mesh_key
    results_key = f"scans/{user_id}/{scan_id}/results.json"
    fitted_suit_key = f"scans/{user_id}/{scan_id}/fitted_suit.glb"

    print(f"[s3] Uploading body mesh: {body_mesh_path} -> s3://{bucket}/{body_mesh_key}")
    s3_client.upload_file(
        str(body_mesh_path),
        bucket,
        body_mesh_key,
        ExtraArgs={"ContentType": "model/obj" if body_mesh_ext == ".obj" else "model/gltf-binary"},
    )

    if fitted_suit_path is not None and fitted_suit_path.exists():
        print(f"[s3] Uploading fitted suit: {fitted_suit_path} -> s3://{bucket}/{fitted_suit_key}")
        s3_client.upload_file(
            str(fitted_suit_path),
            bucket,
            fitted_suit_key,
            ExtraArgs={"ContentType": "model/gltf-binary"},
        )

    print(f"[s3] Uploading results: {results_path} -> s3://{bucket}/{results_key}")
    s3_client.upload_file(
        str(results_path),
        bucket,
        results_key,
        ExtraArgs={"ContentType": "application/json"},
    )

    return {
        "body_mesh_s3_key": body_mesh_key,
        "fitted_suit_s3_key": fitted_suit_key if fitted_suit_path is not None and fitted_suit_path.exists() else "",
        "mesh_s3_key": mesh_key,
        "results_s3_key": results_key,
    }


def delete_scan_images(
    s3_client,
    bucket: str,
    image_keys: List[str],
) -> int:
    """Delete source images from S3 after successful pipeline completion.

    Uses S3 batch delete (up to 1000 keys per request).
    Returns the number of keys deleted.
    """
    if not image_keys:
        return 0

    deleted = 0
    # S3 batch delete supports max 1000 keys per call
    batch_size = 1000
    for start in range(0, len(image_keys), batch_size):
        batch = image_keys[start : start + batch_size]
        response = s3_client.delete_objects(
            Bucket=bucket,
            Delete={
                "Objects": [{"Key": key} for key in batch],
                "Quiet": True,
            },
        )
        errors = response.get("Errors", [])
        deleted += len(batch) - len(errors)
        if errors:
            for err in errors:
                print(f"[s3] WARNING: Failed to delete {err['Key']}: {err['Message']}")

    print(f"[s3] Deleted {deleted}/{len(image_keys)} source images from S3")
    return deleted
