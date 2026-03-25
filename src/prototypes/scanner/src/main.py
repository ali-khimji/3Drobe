import argparse
from pathlib import Path
import sys

# Make sure the src folder is on sys.path so we can import pipeline.*
ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.append(str(ROOT))

from env import load_local_env
from pipeline.pipeline import ScanConfig, run_full_pipeline


load_local_env()


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="3Drobe Scanner - process a scan and produce mesh + measurements."
    )

    parser.add_argument(
        "scan_id",
        help="Unique ID for this scan.",
    )
    parser.add_argument(
        "images_dir",
        help="Directory containing input images.",
    )
    parser.add_argument(
        "scale_type",
        choices=["aruco"],
        help="Scale strategy (currently only 'aruco' is supported).",
    )
    parser.add_argument(
        "user_height_cm",
        type=float,
        help="User reported height in centimetres (used to scale the final 3D body model).",
    )
    parser.add_argument(
        "--output-dir",
        default="data/outputs",
        help="Directory where outputs (mesh, JSON, debug images) will be written.",
    )
    parser.add_argument(
        "--seg-backend",
        choices=["grabcut", "sam2"],
        default="grabcut",
        help="Segmentation backend to use: 'grabcut' (fast, simple) or 'sam2' (high quality, requires extra deps).",
    )
    return parser.parse_args()


def main() -> int:
    print("[main] Starting scanner main()...")

    args = parse_args()
    print("[main] Parsed args:", args)

    images_dir = Path(args.images_dir)
    output_dir = Path(args.output_dir)

    if not images_dir.exists():
        print(f"[error] Images directory does not exist: {images_dir}")
        return 1

    config = ScanConfig(
        scan_id=args.scan_id,
        images_dir=images_dir,
        scale_type=args.scale_type,
        output_dir=output_dir,
        user_height_cm=args.user_height_cm,
        seg_backend=args.seg_backend,
    )

    print("[main] Running full pipeline...")
    result = run_full_pipeline(config)

    print("[main] Pipeline completed.")
    print(result)

    return 0


if __name__ == "__main__":
    sys.exit(main())
