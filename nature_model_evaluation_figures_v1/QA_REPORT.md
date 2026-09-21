# QA report

Status: PASS

## Source integrity

- Text-only: 13 models, 65 model-dataset rows (13 x 5).
- Available-modality: 10 models, 3 datasets, with paired text values and paired deltas retained.
- Open consultation: 11 models, 3 datasets, 6 rubric dimensions retained.
- Exclusions: none.
- New inferential statistics: none; figures are descriptive views of completed aggregate artifacts.

## Static preflight

- Source syntax: pass.
- Publication-safe sans-serif font: pass.
- Minimum detected text size: 5.4 pt, pass.
- Rainbow/unsafe colour map: none.
- Editable SVG/PDF text settings: pass.
- SVG and PDF exports: pass.
- TIFF export at 600 dpi: pass.
- Main figure configured at 182.9 mm double-column width: pass.
- Sampling, hidden missing-data exclusion, demo data, log transforms, and cross-backend plotting: none detected.
- Final validator result: 14 pass, 0 warning, 0 fail.

## Rendered-output audit

- 16 files generated: 4 figures x SVG/PDF/PNG/TIFF.
- PNG previews: 300 dpi.
- TIFF masters: 600 dpi, LZW compression.
- SVG editable text nodes: 54 (Fig. 1), 91 (Fig. S1), 54 (Fig. S2), 94 (Fig. S3).
- Visual inspection at full render: no clipped labels, overlapping labels, missing panels, or unreadable heatmap annotations.
- Colour accessibility: model identity is directly labelled; modality delta cells also carry signed numeric annotations, so red/green is not the sole encoding.

## Remaining manuscript boundary

The completed evaluation summaries do not provide seed/fold variability or confidence intervals for every displayed aggregate. The figures therefore make descriptive comparisons only and should not be described as inferentially significant without a separate approved analysis.
