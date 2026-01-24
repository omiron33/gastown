#!/usr/bin/env python3
"""
Batch standee cutout runner (local or remote).

Default behavior: run on remote host for batching, with a flag to force local.

Examples:
  # Remote (default) for 4 standees, 3-way parallel
  ./scripts/standee_batch_runner.py --standees corpo-assassin street-samurai drone-rigger tech-shaman --parallel 3

  # Remote using explicit image paths
  ./scripts/standee_batch_runner.py --images /abs/path/to/albedo_20260120.png

  # Local run
  ./scripts/standee_batch_runner.py --mode local --standees corpo-assassin street-samurai
"""

from __future__ import annotations

import argparse
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import dataclass
import json
import os
import shlex
from pathlib import Path, PureWindowsPath
from typing import Iterable


IMAGE_EXTS = {".png", ".webp", ".jpg", ".jpeg"}


@dataclass(frozen=True)
class StandeeJob:
    standee_id: str
    image_path: Path
    output_blend: Path
    output_glb: Path
    sticker_path: Path | None = None


def _repo_root() -> Path:
    return Path(__file__).resolve().parents[1]


def _default_outputs(root: Path, standee_id: str, image_path: Path) -> tuple[Path, Path]:
    base = image_path.stem
    blend = root / "assets" / "standees" / standee_id / f"slab_cutout_oak_{base}.blend"
    glb_dir = root / "assets" / "exported" / "glb" / "standees" / standee_id
    glb_dir.mkdir(parents=True, exist_ok=True)
    glb = glb_dir / f"{base}.glb"
    return blend, glb


def _parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Batch run standee cutouts locally or remotely.")
    parser.add_argument("--mode", choices=["remote", "local"], default="remote")
    parser.add_argument("--standees", nargs="+", help="Standee IDs to process.")
    parser.add_argument("--images", nargs="+", help="Explicit image paths to process.")
    parser.add_argument("--parallel", type=int, default=2, help="Max concurrent jobs.")
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--no-pull", action="store_true", help="Do not pull remote outputs back.")

    # Local options
    parser.add_argument(
        "--local-script",
        default=str(_repo_root() / "scripts" / "run-standee-headless.sh"),
        help="Local headless runner script.",
    )

    # Remote options
    parser.add_argument("--remote-host", default="sjfis@100.116.109.96")
    parser.add_argument("--remote-root", default="C:\\cipherphall")
    parser.add_argument("--remote-temp", default="C:\\temp\\standee_batch")
    parser.add_argument(
        "--remote-blender",
        default="C:\\Program Files\\Blender Foundation\\Blender 5.0\\blender.exe",
    )
    parser.add_argument(
        "--ssh-key",
        default=os.environ.get("CIPHERPHALL_SSH_KEY"),
        help="Optional SSH private key to use for remote connections.",
    )
    parser.add_argument(
        "--ssh-opts",
        default=os.environ.get("CIPHERPHALL_SSH_OPTS"),
        help="Additional SSH options (quoted string).",
    )
    parser.add_argument(
        "--ssh-batch",
        action="store_true",
        default=os.environ.get("CIPHERPHALL_SSH_BATCHMODE") == "1",
        help="Enable BatchMode to avoid interactive prompts.",
    )
    parser.add_argument("--sync-scripts", action="store_true", help="Copy scripts to remote before running.")
    parser.add_argument(
        "--sync-base-slab",
        action="store_true",
        help="Copy card_slab_default.blend to remote base asset folder.",
    )
    return parser.parse_args()


def _run(cmd: list[str], *, capture: bool = True) -> subprocess.CompletedProcess:
    return subprocess.run(
        cmd,
        check=False,
        capture_output=capture,
        text=True,
    )

def _build_ssh_args(args: argparse.Namespace) -> list[str]:
    ssh_args: list[str] = []
    if args.ssh_opts:
        ssh_args.extend(shlex.split(args.ssh_opts))
    if args.ssh_batch:
        ssh_args.extend(["-o", "BatchMode=yes"])
    if args.ssh_key:
        ssh_args.extend(["-i", args.ssh_key])
    return ssh_args


def _to_scp_path(win_path: str) -> str:
    drive, rest = win_path.split(":", 1)
    rest = rest.lstrip("\\/").replace("\\", "/")
    return f"/{drive}:/{rest}"


def _ensure_remote_dir(host: str, path: str, ssh_args: list[str]) -> None:
    # Pass a single command string so Windows cmd doesn't split PowerShell args.
    cmd = [
        "ssh",
        *ssh_args,
        host,
        f"powershell -NoProfile -Command \"New-Item -ItemType Directory -Force -Path '{path}'\"",
    ]
    _run(cmd, capture=True)


def _scp(local: Path | str, remote: str, host: str, ssh_args: list[str]) -> subprocess.CompletedProcess:
    return _run(["scp", *ssh_args, str(local), f"{host}:{remote}"])


def _scp_from(remote: str, local: Path, host: str, ssh_args: list[str]) -> subprocess.CompletedProcess:
    return _run(["scp", *ssh_args, f"{host}:{remote}", str(local)])


def _sync_remote_scripts(host: str, remote_root: str, ssh_args: list[str]) -> None:
    repo = _repo_root()
    scripts = [
        repo / "scripts" / "blender_standee_full.py",
        repo / "scripts" / "blender_standee_headless.py",
        repo / "scripts" / "blender_pbr_edge_materials.py",
        repo / "scripts" / "standee_token_hex.py",
        repo / "scripts" / "standee_snap_to_token.py",
    ]
    remote_dir = _to_scp_path(str(PureWindowsPath(remote_root) / "scripts"))
    for script in scripts:
        _scp(script, remote_dir + "/", host, ssh_args)


def _sync_remote_base_slab(host: str, remote_root: str, ssh_args: list[str]) -> None:
    repo = _repo_root()
    slab = repo / "assets" / "standees" / "_base" / "card_slab_default.blend"
    remote_path = _to_scp_path(str(PureWindowsPath(remote_root) / "assets" / "standees" / "_base"))
    _scp(slab, remote_path, host, ssh_args)


def _local_jobs(ids: Iterable[str]) -> list[StandeeJob]:
    repo = _repo_root()
    jobs: list[StandeeJob] = []
    for standee_id in ids:
        standee_dir = repo / "assets" / "standees" / standee_id
        img = _select_latest_image(standee_dir)
        if img is None:
            print(f"[warn] missing image in {standee_dir}")
            continue
        blend, glb = _default_outputs(repo, standee_id, img)
        sticker = _select_sticker_for_image(img)
        jobs.append(StandeeJob(standee_id, img, blend, glb, sticker))
    return jobs


def _image_jobs(paths: Iterable[str]) -> list[StandeeJob]:
    repo = _repo_root()
    jobs: list[StandeeJob] = []
    for raw_path in paths:
        img = Path(raw_path).expanduser().resolve()
        if not img.exists():
            print(f"[warn] missing image path: {img}")
            continue
        standee_id = img.parent.name
        blend, glb = _default_outputs(repo, standee_id, img)
        sticker = _select_sticker_for_image(img)
        jobs.append(StandeeJob(standee_id, img, blend, glb, sticker))
    return jobs


def _select_latest_image(standee_dir: Path) -> Path | None:
    if not standee_dir.exists():
        return None
    candidates = [p for p in standee_dir.iterdir() if p.is_file() and p.suffix.lower() in IMAGE_EXTS]
    if not candidates:
        return None
    return max(candidates, key=lambda p: p.stat().st_mtime)


def _select_sticker_for_image(image_path: Path) -> Path | None:
    stickers_root = image_path.parent / "stickers"
    if not stickers_root.exists():
        return None

    image_path_resolved = image_path.resolve()
    matches: list[tuple[float, Path]] = []
    for meta_path in stickers_root.rglob("sticker_meta_*.json"):
        try:
            meta = json.loads(meta_path.read_text())
        except Exception:
            continue
        source = meta.get("sourceImagePath")
        if not source:
            continue
        try:
            source_path = Path(source).resolve()
        except Exception:
            source_path = None
        if source == str(image_path) or source_path == image_path_resolved:
            base = meta_path.stem.replace("sticker_meta_", "")
            sticker_hex = meta_path.with_name(f"sticker_hex_{base}.png")
            sticker = meta_path.with_name(f"sticker_{base}.png")
            chosen = sticker_hex if sticker_hex.exists() else sticker if sticker.exists() else None
            if chosen is not None:
                matches.append((meta_path.stat().st_mtime, chosen))

    if matches:
        return max(matches, key=lambda item: item[0])[1]

    # Fallback: latest sticker for this character (may not match image)
    sticker_hex_candidates = list(stickers_root.rglob("sticker_hex_*.png"))
    if sticker_hex_candidates:
        return max(sticker_hex_candidates, key=lambda p: p.stat().st_mtime)
    sticker_candidates = list(stickers_root.rglob("sticker_*.png"))
    if sticker_candidates:
        return max(sticker_candidates, key=lambda p: p.stat().st_mtime)

    return None


def _run_local(job: StandeeJob, script_path: str, dry_run: bool) -> tuple[str, float, int]:
    cmd = [
        script_path,
        "--image",
        str(job.image_path),
        "--character",
        job.standee_id,
        "--output-blend",
        str(job.output_blend),
        "--output-glb",
        str(job.output_glb),
    ]
    if job.sticker_path is not None:
        cmd.extend(["--sticker", str(job.sticker_path)])
    start = time.time()
    if dry_run:
        return job.standee_id, 0.0, 0
    proc = _run(cmd, capture=True)
    elapsed = time.time() - start
    return job.standee_id, elapsed, proc.returncode


def _run_remote(
    job: StandeeJob,
    *,
    host: str,
    remote_root: str,
    remote_temp: str,
    remote_blender: str,
    ssh_args: list[str],
    dry_run: bool,
    pull: bool,
) -> tuple[str, float, int]:
    remote_temp_path = PureWindowsPath(remote_temp)
    remote_images = remote_temp_path / "images" / job.standee_id
    remote_outputs = remote_temp_path / "outputs"
    base = job.image_path.stem
    remote_image = remote_images / f"{base}{job.image_path.suffix}"
    remote_sticker = remote_images / (job.sticker_path.name if job.sticker_path else "token_sticker.png")
    remote_blend = remote_outputs / f"standee_{job.standee_id}_{base}.blend"
    remote_glb = remote_outputs / f"standee_{job.standee_id}_{base}.glb"

    _ensure_remote_dir(host, str(remote_images), ssh_args)
    _ensure_remote_dir(host, str(remote_outputs), ssh_args)

    if dry_run:
        return job.standee_id, 0.0, 0

    scp_image = _scp(job.image_path, _to_scp_path(str(remote_image)), host, ssh_args)
    if scp_image.returncode != 0:
        err = scp_image.stderr.strip() if scp_image.stderr else "scp failed"
        print(f"[error] scp image failed for {job.standee_id}: {err}")
        return job.standee_id, 0.0, scp_image.returncode or 1

    if job.sticker_path is not None:
        scp_sticker = _scp(job.sticker_path, _to_scp_path(str(remote_sticker)), host, ssh_args)
        if scp_sticker.returncode != 0:
            err = scp_sticker.stderr.strip() if scp_sticker.stderr else "scp failed"
            print(f"[error] scp sticker failed for {job.standee_id}: {err}")
            return job.standee_id, 0.0, scp_sticker.returncode or 1

    script_path = str(PureWindowsPath(remote_root) / "scripts" / "blender_standee_headless.py")
    cmd = (
        f"\"{remote_blender}\" -b --factory-startup --python \"{script_path}\" -- "
        f"--image \"{remote_image}\" --character \"{job.standee_id}\" "
        f"--output-blend \"{remote_blend}\" --output-glb \"{remote_glb}\""
    )
    if job.sticker_path is not None:
        cmd = cmd + f" --sticker \"{remote_sticker}\""

    start = time.time()
    proc = _run(["ssh", *ssh_args, host, cmd], capture=True)
    elapsed = time.time() - start

    if pull and proc.returncode == 0:
        scp_blend = _scp_from(_to_scp_path(str(remote_blend)), job.output_blend, host, ssh_args)
        if scp_blend.returncode != 0:
            err = scp_blend.stderr.strip() if scp_blend.stderr else "scp failed"
            print(f"[error] scp blend failed for {job.standee_id}: {err}")
            return job.standee_id, elapsed, scp_blend.returncode or 1
        scp_glb = _scp_from(_to_scp_path(str(remote_glb)), job.output_glb, host, ssh_args)
        if scp_glb.returncode != 0:
            err = scp_glb.stderr.strip() if scp_glb.stderr else "scp failed"
            print(f"[error] scp glb failed for {job.standee_id}: {err}")
            return job.standee_id, elapsed, scp_glb.returncode or 1

    return job.standee_id, elapsed, proc.returncode


def main() -> int:
    args = _parse_args()
    ssh_args = _build_ssh_args(args)
    if args.images:
        jobs = _image_jobs(args.images)
    elif args.standees:
        jobs = _local_jobs(args.standees)
    else:
        print("No standee IDs or images provided.")
        return 1
    if not jobs:
        print("No valid standee jobs found.")
        return 1

    if args.mode == "remote":
        _ensure_remote_dir(args.remote_host, args.remote_temp, ssh_args)
        if args.sync_scripts:
            _sync_remote_scripts(args.remote_host, args.remote_root, ssh_args)
        if args.sync_base_slab:
            _ensure_remote_dir(
                args.remote_host,
                os.path.join(args.remote_root, "assets", "standees", "_base"),
                ssh_args,
            )
            _sync_remote_base_slab(args.remote_host, args.remote_root, ssh_args)

    results: list[tuple[str, float, int]] = []
    with ThreadPoolExecutor(max_workers=max(1, args.parallel)) as pool:
        futures = []
        for job in jobs:
            if args.mode == "local":
                futures.append(pool.submit(_run_local, job, args.local_script, args.dry_run))
            else:
                futures.append(
                    pool.submit(
                        _run_remote,
                        job,
                        host=args.remote_host,
                        remote_root=args.remote_root,
                        remote_temp=args.remote_temp,
                        remote_blender=args.remote_blender,
                        ssh_args=ssh_args,
                        dry_run=args.dry_run,
                        pull=not args.no_pull,
                    )
                )
        for fut in as_completed(futures):
            results.append(fut.result())

    print("Standee batch results:")
    total = 0.0
    count = 0
    failures = 0
    for standee_id, elapsed, code in sorted(results):
        if code == 0:
            print(f"  {standee_id}: {elapsed:.3f}s")
            total += elapsed
            count += 1
        else:
            print(f"  {standee_id}: ERROR exit={code}")
            failures += 1
    if count:
        print(f"Average: {total / count:.3f}s over {count} jobs")
    return 0 if failures == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
