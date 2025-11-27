import argparse
from pathlib import Path
import sys

# Make sure the src folder is on sys.path so we can import pipeline.*
ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.append(str(ROOT))

from pipeline.dummy_pipeline import ScanConfig, run_dummy_pipeline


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
        required=True,
        choices=["aruco", "credit_card", "ruler"],
    )
    parser.add_argument(
        "--output-dir",
        default="data/outputs",
    )
    return parser.parse_args()


def main() -> int:
    print("[main] Starting scanner main()...")  # DEBUG PRINT

    args = parse_args()
    print("[main] Parsed args:", args)  # DEBUG PRINT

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
    )

    print("[main] Running dummy pipeline...")  # DEBUG PRINT

    result = run_dummy_pipeline(config)

    print("[main] Pipeline completed.")  # DEBUG PRINT
    print(result)

    return 0


if __name__ == "__main__":
    print("[debug] __main__ executed")  # DEBUG PRINT
    sys.exit(main())
