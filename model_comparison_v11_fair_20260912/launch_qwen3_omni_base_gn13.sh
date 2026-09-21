#!/usr/bin/env bash
set -euo pipefail

ROOT=/home/guofeng/benchmark_v9_test/model_comparison_v11_fair_20260912
mkdir -p "$ROOT/logs"

export CUDA_VISIBLE_DEVICES=0
export FPS=0.5
export FPS_MAX_FRAMES=64
export VIDEO_MAX_TOKEN_NUM=256
export PYTORCH_ALLOC_CONF=expandable_segments:True

exec /home/guofeng/.conda/envs/h100_vllm/bin/vllm serve \
  /data/shared/models/Qwen3-Omni-30B-A3B-Instruct \
  --served-model-name qwen3-omni-30b-base \
  --host 0.0.0.0 \
  --port 18040 \
  --dtype bfloat16 \
  --max-model-len 16384 \
  --gpu-memory-utilization 0.90 \
  --trust-remote-code \
  >>"$ROOT/logs/qwen3_omni_base_server.log" 2>&1
