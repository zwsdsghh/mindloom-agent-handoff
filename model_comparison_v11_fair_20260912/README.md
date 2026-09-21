# Open-consultation fair evaluation v11

This is an independent, versioned evaluation. It does not overwrite v9/v10 code or outputs.

## Frozen comparison

- Targets: the 347 primary targets from `model_comparison_open_dialogue/targets_primary.jsonl`.
- Independent unit: case. Multiple views/records from one case are averaged before inference.
- Models: `psytwin-psych-s9b1m-ckpt1200`, `qwen3-omni-30b-base`, `qwen3.8-27b`, and `qwen3-32b`.
- Primary contrasts: PsyTwin versus each of the three controls.
- Practical-equivalence margin: 2 points on the normalized 0–100 score, fixed before judging.

## Main changes from v10

1. One candidate per judging prompt; no listwise display of 11 responses.
2. Candidate identity is absent from the judging prompt.
3. Six behavior-anchored 0/1/2 dimensions; safety defects and severity are separate.
4. Case-first aggregation, equal dataset macro average, stratified case bootstrap confidence intervals.
5. Prespecified paired comparisons with Holm correction and an equivalence/inconclusive category.
6. Judge agreement includes absolute-agreement ICC, not Pearson alone.
7. Response length and length-stratified sensitivity outputs are retained for audit.

Automated judges are not a substitute for clinician evaluation. Until a stratified expert calibration set is completed, results support only an automated benchmark claim, not clinical effectiveness or deployment readiness.

## Files

- `protocol_v11.json`: frozen design and decision rules.
- `generate_candidates_v11.py`: resumable candidate generation.
- `judge_pointwise_v11.py`: single-candidate blinded judging.
- `aggregate_v11.py`: case-level aggregation, uncertainty, multiplicity and agreement.
- `audit_v11.py`: artifact-level completeness and range checks.
- `services/`: isolated user-systemd model services used for this run.

