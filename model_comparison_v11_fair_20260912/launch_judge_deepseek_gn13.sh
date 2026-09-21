#!/usr/bin/env bash
set -euo pipefail

ROOT=/home/guofeng/benchmark_v9_test/model_comparison_v11_fair_20260912
mkdir -p "$ROOT/logs"
export CUDA_VISIBLE_DEVICES=0
export PYTHONUNBUFFERED=1
export PYTORCH_ALLOC_CONF=expandable_segments:True

exec /home/guofeng/.conda/envs/h100_vllm/bin/vllm serve \
  /data/shared/hf_models/DeepSeek-R1-Distill-Llama-8B \
  --served-model-name deepseek-r1-llama-8b-judge \
  --host 0.0.0.0 \
  --port 18031 \
  --gpu-memory-utilization 0.86 \
  --max-model-len 8192 \
  --trust-remote-code \
  >>"$ROOT/logs/judge_deepseek_server.log" 2>&1
