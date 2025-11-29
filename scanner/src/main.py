import argparse
from pathlib import Path
import sys

# Make sure the src folder is on sys.path so we can import pipeline.*
ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.append(str(ROOT))

from pipeline.pipeline import ScanConfig, run_full_pipeline


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="3Drobe Scanner - process a scan and produce mesh + measurements."
    )
    parser.add_argument(
        "--scan-id", required=True, help="Unique ID for this scan."
    )
    parser.add_argument(
        "--images-dir", required=True, help="Directory containing input images."
    )
    parser.add_argument(
        "--scale-type",
        default="aruco",
        choices=["aruco"],
        help="Scaling strategy. Currently only ArUco markers are supported.",
    )
    parser.add_argument(
        "--user-height-cm",
        type=float,
        required=True,
        help="User standing height in centimetres (used to set absolute scale).",
    )
    parser.add_argument(
        "--output-dir",
        default="data/outputs",
        help="Directory to write mesh and JSON outputs.",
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
        user_height_cm=args.user_height_cm,
        output_dir=output_dir,
    )

    print("[main] Running full pipeline...")

    result = run_full_pipeline(config)

    print("[main] Pipeline completed.")
    print(result)

    return 0


if __name__ == "__main__":
    print("[debug] __main__ executed")
    sys.exit(main())
