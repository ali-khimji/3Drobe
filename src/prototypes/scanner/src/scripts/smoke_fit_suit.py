from __future__ import annotations

import argparse
import json
import os
from pathlib import Path

from src.pipeline.suit_fitting import fit_suit_to_body_mesh


def _default_output_path(body_mesh_path: Path) -> Path:
    # Keep smoke output beside the body mesh for easy visual validation.
    return body_mesh_path.with_name(f"{body_mesh_path.stem}_suit_smoke.glb")


def main() -> int:
    parser = argparse.ArgumentParser(
        description=(
            "Run a local smoke test of suit fitting against a generated/scanned body mesh."
        )
    )
    parser.add_argument(
        "--body-mesh",
        type=Path,
        required=True,
        help="Path to user body mesh (.obj/.glb) produced by scanner pipeline.",
    )
    parser.add_argument(
        "--out",
        type=Path,
        default=None,
        help="Output path for fitted suit GLB. Defaults to <body>_suit_smoke.glb.",
    )
    parser.add_argument(
        "--avatar-template",
        type=Path,
        default=None,
        help="Optional override path for avatar_base.glb template.",
    )
    parser.add_argument(
        "--suit-template",
        type=Path,
        default=None,
        help="Optional override path for Suit_Slim.glb template.",
    )
    args = parser.parse_args()

    body_mesh_path = args.body_mesh.resolve()
    if not body_mesh_path.exists():
        print(f"[smoke-fit] ERROR: body mesh not found: {body_mesh_path}")
        return 2

    output_path = (args.out.resolve() if args.out else _default_output_path(body_mesh_path))

    if args.avatar_template:
        os.environ["AVATAR_TEMPLATE_GLB"] = str(args.avatar_template.resolve())
    if args.suit_template:
        os.environ["SUIT_TEMPLATE_GLB"] = str(args.suit_template.resolve())

    result = fit_suit_to_body_mesh(
        body_mesh_path=body_mesh_path,
        output_suit_path=output_path,
        measurements_mm=None,
    )

    print("[smoke-fit] status:", result.status)
    print("[smoke-fit] output:", result.fitted_suit_path)
    print("[smoke-fit] warnings:", len(result.warnings))
    for warning in result.warnings:
        print(f"[smoke-fit] warning: {warning}")

    print("[smoke-fit] fit_meta:")
    print(json.dumps(result.fit_meta, indent=2))

    if result.status != "success" or result.fitted_suit_path is None:
        return 1
    if not Path(result.fitted_suit_path).exists():
        print("[smoke-fit] ERROR: fitter reported success but no output file exists")
        return 1

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
