#!/usr/bin/env python3
"""Upload the frozen Omni generation artifacts without overwriting remote data."""

from __future__ import annotations

import hashlib
import json
import os
from pathlib import Path

import paramiko


LOCAL_ROOT = Path(r"E:\data expand\model_comparison_v11_fair_20260912")
REMOTE_ROOT = "/home/guofeng/benchmark_v9_test/model_comparison_v11_fair_20260912"
MODEL = os.environ.get("BENCH_MODEL", "qwen3-omni-30b")
FILES = ["predictions.jsonl", "summary.json", "RUN_MANIFEST_20260917.json"]


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def main() -> None:
    password = os.environ.get("BENCH_SSH_PASSWORD")
    if not password:
        raise SystemExit("BENCH_SSH_PASSWORD is required")

    local_dir = LOCAL_ROOT / "results" / "generations" / MODEL
    remote_dir = f"{REMOTE_ROOT}/results/generations/{MODEL}"
    config_name = os.environ.get("BENCH_CONFIG", "models_candidates_omni_128_20260917.json")
    local_config = LOCAL_ROOT / "config" / config_name
    remote_config = f"{REMOTE_ROOT}/config/{config_name}"

    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    client.connect("10.6.51.128", username="guofeng", password=password, timeout=15)
    try:
        _, stdout, stderr = client.exec_command(
            f"test -e '{remote_dir}' && echo EXISTS || echo MISSING; "
            f"test -e '{remote_config}' && echo CONFIG_EXISTS || echo CONFIG_MISSING"
        )
        state = stdout.read().decode("utf-8").splitlines()
        error = stderr.read().decode("utf-8").strip()
        if error:
            raise RuntimeError(error)
        if "EXISTS" in state:
            raise RuntimeError(f"refusing to overwrite existing remote directory: {remote_dir}")
        if "CONFIG_EXISTS" in state:
            raise RuntimeError(f"refusing to overwrite existing remote config: {remote_config}")

        _, stdout, stderr = client.exec_command(f"mkdir -p '{remote_dir}' '{REMOTE_ROOT}/config'")
        stdout.channel.recv_exit_status()
        error = stderr.read().decode("utf-8").strip()
        if error:
            raise RuntimeError(error)

        sftp = client.open_sftp()
        try:
            for name in FILES:
                sftp.put(str(local_dir / name), f"{remote_dir}/{name}")
            sftp.put(str(local_config), remote_config)
        finally:
            sftp.close()

        local_hashes = {name: sha256(local_dir / name) for name in FILES}
        local_hashes[config_name] = sha256(local_config)
        paths = " ".join(
            [f"'{remote_dir}/{name}'" for name in FILES] + [f"'{remote_config}'"]
        )
        _, stdout, stderr = client.exec_command(f"sha256sum {paths}")
        remote_lines = stdout.read().decode("utf-8").splitlines()
        error = stderr.read().decode("utf-8").strip()
        if error:
            raise RuntimeError(error)
        remote_hashes = {line.split(maxsplit=1)[1].rsplit("/", 1)[-1]: line.split()[0] for line in remote_lines}
        mismatches = {
            name: {"local": value, "remote": remote_hashes.get(name)}
            for name, value in local_hashes.items()
            if remote_hashes.get(name) != value
        }
        print(
            json.dumps(
                {
                    "remote_dir": remote_dir,
                    "uploaded_files": [*FILES, config_name],
                    "hash_match": not mismatches,
                    "mismatches": mismatches,
                },
                ensure_ascii=False,
                indent=2,
            )
        )
        if mismatches:
            raise SystemExit(1)
    finally:
        client.close()


if __name__ == "__main__":
    main()
