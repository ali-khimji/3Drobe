from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional
import os
import platform
import shutil
import subprocess
import time


@dataclass
class BlenderSuitFitResult:
    status: str
    warnings: List[str]
    fitted_suit_path: Optional[Path]
    fit_meta: Dict[str, object]


@dataclass
class SuitTemplateSet:
    mode: str
    garment_paths: List[Path]
    description: str


def _repo_root() -> Path:
    return Path(__file__).resolve().parents[5]


def _default_suit_template_root() -> Path:
    return _repo_root() / "src" / "backend" / "assets" / "FIT_PROFILES"


def _default_suit_template_path() -> Path:
    return _default_suit_template_root() / "Suit_Slim.glb"


def _default_separated_suit_paths() -> List[Path]:
    base = _default_suit_template_root() / "Suit_Slim"
    return [
        base / "Suit_Slim_Pants" / "Suit_Slim_Pants.obj",
        base / "Suit_Slim_Jacket" / "Suit_Slim_Jacket.obj",
    ]


def _default_avatar_template_path() -> Path:
    return _repo_root() / "src" / "backend" / "assets" / "AVATAR_TEMPLATE" / "avatar_base.glb"


def _blender_script_path() -> Path:
    return Path(__file__).resolve().with_name("blender_fit_script.py")


def _candidate_blender_paths() -> List[Path]:
    system = platform.system().lower()
    if system == "windows":
        return [
            Path("C:/Program Files/Blender Foundation/Blender/blender.exe"),
            Path("C:/Program Files/Blender Foundation/Blender 5.0/blender.exe"),
            Path("C:/Program Files/Blender Foundation/Blender 4.5/blender.exe"),
            Path("C:/Program Files/Blender Foundation/Blender 4.4/blender.exe"),
            Path("C:/Program Files/Blender Foundation/Blender 4.3/blender.exe"),
        ]
    if system == "darwin":
        return [
            Path("/Applications/Blender.app/Contents/MacOS/Blender"),
            Path.home() / "Applications" / "Blender.app" / "Contents" / "MacOS" / "Blender",
        ]
    return [
        Path("/usr/bin/blender"),
        Path("/usr/local/bin/blender"),
        Path("/snap/bin/blender"),
        Path("/var/lib/flatpak/exports/bin/org.blender.Blender"),
        Path.home() / ".local" / "bin" / "blender",
    ]


def _resolve_blender_executable() -> tuple[Optional[str], str]:
    configured = os.environ.get("BLENDER_EXECUTABLE", "").strip()
    if configured:
        configured_path = Path(configured)
        if configured_path.exists():
            return str(configured_path), "BLENDER_EXECUTABLE"
        return configured, "BLENDER_EXECUTABLE"

    from_path = shutil.which("blender")
    if from_path:
        return from_path, "PATH"

    for candidate in _candidate_blender_paths():
        if candidate.exists():
            return str(candidate), "auto_discovery"

    return None, "unresolved"


def _resolve_fit_mode() -> str:
    mode = os.environ.get("BLENDER_SUIT_FIT_MODE", "cloth").strip().lower()
    return mode if mode in {"cloth", "fast"} else "cloth"


def _resolve_timeout_seconds() -> int:
    raw = os.environ.get("BLENDER_SUIT_FIT_TIMEOUT_SEC", "300").strip()
    try:
        return max(30, int(raw))
    except ValueError:
        return 300


def _resolve_suit_template_set() -> SuitTemplateSet:
    separated_paths = _default_separated_suit_paths()
    if all(path.exists() for path in separated_paths):
        return SuitTemplateSet(
            mode="separated",
            garment_paths=separated_paths,
            description="separate pants and jacket OBJ assets",
        )

    template_env = os.environ.get("SUIT_TEMPLATE_GLB")
    template_path = Path(template_env) if template_env else _default_suit_template_path()
    return SuitTemplateSet(
        mode="single",
        garment_paths=[template_path],
        description="single suit template asset",
    )


def fit_suit_with_blender(
    body_mesh_path: Path,
    output_suit_path: Path,
    debug_exports: bool = False,
) -> BlenderSuitFitResult:
    warnings: List[str] = []

    avatar_template_env = os.environ.get("AVATAR_TEMPLATE_GLB")
    suit_template_set = _resolve_suit_template_set()
    avatar_template_path = (
        Path(avatar_template_env) if avatar_template_env else _default_avatar_template_path()
    )
    blender_executable, blender_resolution = _resolve_blender_executable()
    blender_script_path = _blender_script_path()
    fit_mode = _resolve_fit_mode()
    timeout_seconds = _resolve_timeout_seconds()
    temp_output_path = output_suit_path.with_name(
        f"{output_suit_path.stem}__blender_tmp{output_suit_path.suffix}"
    )
    debug_avatar_body_path = output_suit_path.with_name(
        f"{output_suit_path.stem}_debug_1_avatar_body.glb"
    )
    debug_garments_body_path = output_suit_path.with_name(
        f"{output_suit_path.stem}_debug_2_garments_body.glb"
    )
    debug_pre_shrinkwrap_path = output_suit_path.with_name(
        f"{output_suit_path.stem}_debug_3_pre_shrinkwrap.glb"
    )
    debug_shrinkwrap_path = output_suit_path.with_name(
        f"{output_suit_path.stem}_debug_4_shrinkwrap.glb"
    )

    fit_meta: Dict[str, object] = {
        "status": "pending",
        "solver": "blender_cloth_simulation",
        "body_mesh_path": str(body_mesh_path),
        "fitted_suit_path": str(output_suit_path),
        "template_suit_mode": suit_template_set.mode,
        "template_suit_description": suit_template_set.description,
        "template_suit_paths": [str(path) for path in suit_template_set.garment_paths],
        "template_avatar_path": str(avatar_template_path),
        "blender_script_path": str(blender_script_path),
        "debug_avatar_body_path": str(debug_avatar_body_path),
        "debug_garments_body_path": str(debug_garments_body_path),
        "debug_pre_shrinkwrap_path": str(debug_pre_shrinkwrap_path),
        "debug_shrinkwrap_path": str(debug_shrinkwrap_path),
        "debug_exports": debug_exports,
        "blender_executable": blender_executable,
        "blender_resolution": blender_resolution,
        "fit_mode": fit_mode,
        "timeout_seconds": timeout_seconds,
        "runtime_seconds": None,
        "command": None,
        "return_code": None,
        "stdout": None,
        "stderr": None,
        "output_exists": False,
    }

    print(f"[blender-fit] Starting Blender suit fit for: {body_mesh_path}")

    if not body_mesh_path.exists():
        warnings.append(f"Body mesh missing: {body_mesh_path}")
        fit_meta["status"] = "failed"
        return BlenderSuitFitResult("failed", warnings, None, fit_meta)

    missing_templates = [path for path in suit_template_set.garment_paths if not path.exists()]
    if missing_templates:
        warnings.append(
            "Suit template missing: " + ", ".join(str(path) for path in missing_templates)
        )
        fit_meta["status"] = "failed"
        return BlenderSuitFitResult("failed", warnings, None, fit_meta)

    if not blender_script_path.exists():
        warnings.append(f"Blender fit script missing: {blender_script_path}")
        fit_meta["status"] = "failed"
        return BlenderSuitFitResult("failed", warnings, None, fit_meta)

    if not blender_executable:
        warnings.append(
            "Blender executable not found. Set BLENDER_EXECUTABLE, add Blender to PATH, "
            "or install Blender in a standard OS location."
        )
        fit_meta["status"] = "failed"
        return BlenderSuitFitResult("failed", warnings, None, fit_meta)

    command = [
        blender_executable,
        "-b",
        "-P",
        str(blender_script_path),
        "--",
        str(body_mesh_path),
        str(temp_output_path),
        str(avatar_template_path),
        "1" if debug_exports else "0",
        str(debug_avatar_body_path),
        str(debug_garments_body_path),
        str(debug_pre_shrinkwrap_path),
        str(debug_shrinkwrap_path),
        fit_mode,
        *[str(path) for path in suit_template_set.garment_paths],
    ]
    fit_meta["command"] = command

    temp_output_path.parent.mkdir(parents=True, exist_ok=True)
    if temp_output_path.exists():
        temp_output_path.unlink()

    started_at = time.perf_counter()
    try:
        print(f"[blender-fit] Launching Blender in {fit_mode} mode")
        completed = subprocess.run(
            command,
            capture_output=True,
            text=True,
            timeout=timeout_seconds,
            check=False,
        )
        runtime_seconds = time.perf_counter() - started_at
        fit_meta["runtime_seconds"] = runtime_seconds
        fit_meta["return_code"] = completed.returncode
        fit_meta["stdout"] = completed.stdout
        fit_meta["stderr"] = completed.stderr
        fit_meta["output_exists"] = temp_output_path.exists()

        print(f"[blender-fit] Blender finished with return code {completed.returncode}")

        if completed.returncode == 0 and temp_output_path.exists():
            if output_suit_path.exists():
                output_suit_path.unlink()
            temp_output_path.replace(output_suit_path)
            fit_meta["status"] = "success"
            fit_meta["output_exists"] = True
            return BlenderSuitFitResult("success", warnings, output_suit_path, fit_meta)

        if completed.returncode != 0:
            warnings.append(f"Blender exited with code {completed.returncode}")
        if not temp_output_path.exists():
            warnings.append(f"Blender did not produce output: {temp_output_path}")

        fit_meta["status"] = "failed"
        return BlenderSuitFitResult("failed", warnings, None, fit_meta)
    except FileNotFoundError:
        runtime_seconds = time.perf_counter() - started_at
        warnings.append(
            f"Blender executable not found: {blender_executable}. "
            "Set BLENDER_EXECUTABLE, add Blender to PATH, or install Blender in a standard OS location."
        )
        fit_meta["runtime_seconds"] = runtime_seconds
        fit_meta["status"] = "failed"
        return BlenderSuitFitResult("failed", warnings, None, fit_meta)
    except subprocess.TimeoutExpired as exc:
        runtime_seconds = time.perf_counter() - started_at
        warnings.append(f"Blender fitting timed out after {timeout_seconds} seconds")
        fit_meta["runtime_seconds"] = runtime_seconds
        fit_meta["status"] = "failed"
        fit_meta["stdout"] = exc.stdout
        fit_meta["stderr"] = exc.stderr
        fit_meta["return_code"] = None
        if temp_output_path.exists():
            temp_output_path.unlink()
        return BlenderSuitFitResult("failed", warnings, None, fit_meta)
    except Exception as exc:
        runtime_seconds = time.perf_counter() - started_at
        warnings.append(f"Blender suit fitting failed: {exc}")
        fit_meta["runtime_seconds"] = runtime_seconds
        fit_meta["status"] = "failed"
        if temp_output_path.exists():
            temp_output_path.unlink()
        return BlenderSuitFitResult("failed", warnings, None, fit_meta)
    finally:
        if temp_output_path.exists():
            try:
                temp_output_path.unlink()
            except OSError:
                pass
