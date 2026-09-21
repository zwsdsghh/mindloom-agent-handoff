# Nature-style model evaluation figures v1

This independent output package replots the completed unified MindLoom v10 model evaluation without modifying the frozen evaluation artifacts or their original PNG figures.

## Figure contract

- Core conclusion: compare model performance across text-only MCQ, available-modality, and open-consultation evaluations while visually emphasizing the MindLoom family.
- Evidence chain: `fig1` gives the three primary aggregate comparisons; `figS1` preserves all text datasets; `figS2` shows every paired multimodal delta; `figS3` preserves all six open-consultation rubric dimensions.
- Archetype: quantitative grid with one three-panel overview and three supporting heatmaps.
- Backend: Python/matplotlib only.
- Export: editable SVG and PDF, 300-dpi PNG, and 600-dpi LZW TIFF.

## Data mapping

- Text panel: `text/comparison_summary.json` -> `overall.case_macro_joint_accuracy`.
- Text heatmap: same file -> `by_dataset.case_macro_joint_accuracy`.
- Available-modality panel: `multimodal/summary.json` -> mean of the three datasets for `available_modality.joint_accuracy`; paired text uses the matching `paired_text_only.joint_accuracy`.
- Multimodal heatmap: same file -> `paired_delta.joint_accuracy` for all model-dataset cells.
- Open panel: `open/summary.json` -> `dataset_macro_ranking_secondary.dataset_macro_overall`.
- Open heatmap: same file -> equal mean across the three datasets of each `case_macro` rubric dimension.

No rows, models, datasets, or rubric dimensions are excluded. The figures are descriptive; no new inferential statistics are introduced.

## Palette

External baselines use a restrained cool indigo family. MindLoom variants use low-saturation rose hues. Positive and negative modality deltas use muted green and red, respectively. Color is not the sole identifier: every row is directly labelled and every heatmap cell is annotated.

## Reproduce

```powershell
python .\plot_model_evaluation_nature.py
```
