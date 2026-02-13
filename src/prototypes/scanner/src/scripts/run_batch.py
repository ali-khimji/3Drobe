from __future__ import annotations

import json
from pathlib import Path

from src.pipeline.pipeline import ScanConfig, run_full_pipeline


def main() -> None:
    # Adjust these paths for your repo
    scans_root = Path("data/scans")
    outputs_root = Path("data/outputs_batch")
    outputs_root.mkdir(parents=True, exist_ok=True)

    user_height_cm = 175.0  # change as needed

    rows = []

    for scan_dir in sorted([p for p in scans_root.iterdir() if p.is_dir()]):
        scan_id = scan_dir.name
        out_dir = outputs_root / scan_id
        out_dir.mkdir(parents=True, exist_ok=True)

        cfg = ScanConfig(
            scan_id=scan_id,
            images_dir=scan_dir,
            scale_type="aruco",
            output_dir=out_dir,
            user_height_cm=user_height_cm,
            seg_backend="sam2",
        )

        res = run_full_pipeline(cfg)

        # Also load the results json to summarize key fields
        data = json.loads(Path(res.measurements_path).read_text(encoding="utf-8"))
        rows.append(
            {
                "scan_id": scan_id,
                "status": data.get("status"),
                "quality_grade": data.get("scan_quality", {}).get("grade"),
                "mesh_path": data.get("mesh_path"),
                "mesh_meas_status": (data.get("mesh_measurements") or {}).get("status"),
            }
        )

    summary_path = outputs_root / "summary.json"
    summary_path.write_text(json.dumps(rows, indent=2), encoding="utf-8")
    print(f"Wrote summary to {summary_path}")


if __name__ == "__main__":
    main()
