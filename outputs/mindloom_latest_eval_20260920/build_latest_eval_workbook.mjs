import fs from "node:fs/promises";
import path from "node:path";
import { FileBlob, SpreadsheetFile, Workbook } from "@oai/artifact-tool";

const projectRoot = "E:\\data expand\\ref\\model_comparison_merged_final_dpo3_20260917";
const historicalRoot = "E:\\data expand\\ref\\model_comparison_v10_mindloom_supplement";
const outputDir = "E:\\data expand\\outputs\\mindloom_latest_eval_20260920";
const outputPath = path.join(outputDir, "MindLoom_最新评测结果_20260920.xlsx");
const previewDir = path.join(outputDir, "previews");

const textSummaryPath = path.join(projectRoot, "results", "text", "mindloom-merged-final-dpo3", "summary.json");
const textPredictionsPath = path.join(projectRoot, "results", "text", "mindloom-merged-final-dpo3", "predictions.jsonl");
const mmSummaryPath = path.join(projectRoot, "results", "multimodal", "mindloom-merged-final-dpo3", "summary.json");
const mmPredictionsPath = path.join(projectRoot, "results", "multimodal", "mindloom-merged-final-dpo3", "predictions.jsonl");
const pairedSummaryPath = path.join(projectRoot, "results", "multimodal", "final_report", "summary.json");
const auditPath = path.join(projectRoot, "results", "cross_version_protocol_audit.json");
const versionCsvPath = path.join(projectRoot, "figure_version_comparison", "outputs", "source_data.csv");
const historicalTextPath = path.join(historicalRoot, "results", "text", "comparison_summary.json");
const historicalMmPath = path.join(historicalRoot, "results", "multimodal", "summary.json");

const readJson = async (p) => JSON.parse(await fs.readFile(p, "utf8"));
const readJsonl = async (p) => (await fs.readFile(p, "utf8"))
  .split(/\r?\n/)
  .filter(Boolean)
  .map((line) => JSON.parse(line));

const [textSummary, textPredictions, mmSummary, mmPredictions, pairedSummary, audit, versionCsv, historicalText, historicalMm] = await Promise.all([
  readJson(textSummaryPath),
  readJsonl(textPredictionsPath),
  readJson(mmSummaryPath),
  readJsonl(mmPredictionsPath),
  readJson(pairedSummaryPath),
  readJson(auditPath),
  fs.readFile(versionCsvPath, "utf8"),
  readJson(historicalTextPath),
  readJson(historicalMmPath),
]);

const COLORS = {
  navy: "#294C60",
  blue: "#4F86C6",
  cyan: "#57B8C8",
  mint: "#72C7A5",
  coral: "#F4776E",
  paleBlue: "#EAF2F8",
  paleMint: "#E9F6F1",
  paleCoral: "#FDEBE9",
  paleGray: "#F4F6F8",
  gray: "#6F7C87",
  grid: "#D8E0E6",
  dark: "#1F2D36",
  white: "#FFFFFF",
  amber: "#F4B942",
};
const FONT = "Arial";

const pct = (v) => v == null ? null : Number(v);
const pp = (v) => v == null ? null : Number(v);
const datasetLabel = (key) => ({
  PsyDTCorpus: "PsyDT",
  avec2014: "AVEC2014",
  avec2017_daicwoz_reclip: "AVEC2017",
  cmdc: "CMDC",
  dvlog: "DVLOG",
}[key] ?? key);

const modelLabel = (key) => ({
  mindloom: "MindLoom v9",
  "mindloom-v10-parent-final": "MindLoom v10 Parent",
  "mindloom-v10-four-state": "MindLoom v10 4-State",
  "mindloom-merged-final-dpo3": "MindLoom latest DPO3",
  "qwen3.8-27b": "Qwen3.8-27B",
  "lingshu-32b": "Lingshu-32B",
  "qwen3-omni-30b": "Qwen3-Omni-30B",
  "qwen3-32b": "Qwen3-32B",
  "glm-5.3-flash": "GLM-5.3-Flash",
  "deepseek-v4-flash": "DeepSeek-V4-Flash",
  "hulu-med-32b": "Hulu-Med-32B",
  "qwen2.5-vl-7b": "Qwen2.5-VL-7B",
  "medgemma-27b-it": "MedGemma-27B-it",
  "qwen3-4b": "Qwen3-4B",
}[key] ?? key);

const modelGroup = (key) => {
  if (key === "mindloom-merged-final-dpo3") return "MindLoom 最新版本";
  if (["mindloom", "mindloom-v10-parent-final", "mindloom-v10-four-state"].includes(key)) return "MindLoom 历史版本";
  return "对照模型";
};

const csvLines = versionCsv.trim().split(/\r?\n/);
const csvHeaders = csvLines[0].split(",");
const versionRows = csvLines.slice(1).map((line) => {
  const parts = line.split(",");
  return Object.fromEntries(csvHeaders.map((h, i) => [h, parts[i] ?? ""]));
});

const workbook = Workbook.create();
const overview = workbook.worksheets.add("概览");
const modelOverview = workbook.worksheets.add("模型总览");
const allTextSheet = workbook.worksheets.add("全模型文本");
const allMmSheet = workbook.worksheets.add("全模型多模态");
const textSheet = workbook.worksheets.add("文本结果");
const mmSheet = workbook.worksheets.add("多模态配对");
const versionSheet = workbook.worksheets.add("版本对比");
const textDetail = workbook.worksheets.add("文本明细");
const mmDetail = workbook.worksheets.add("多模态明细");
const protocolSheet = workbook.worksheets.add("协议与来源");

for (const sheet of [overview, modelOverview, allTextSheet, allMmSheet, textSheet, mmSheet, versionSheet, textDetail, mmDetail, protocolSheet]) {
  sheet.showGridLines = false;
  sheet.getRange("A1:AB1200").format.font = { name: FONT, size: 10, color: COLORS.dark };
  sheet.getRange("A1:AB1200").format.verticalAlignment = "center";
}
overview.tabColor = COLORS.navy;
modelOverview.tabColor = COLORS.coral;
allTextSheet.tabColor = COLORS.blue;
allMmSheet.tabColor = COLORS.cyan;
textSheet.tabColor = COLORS.blue;
mmSheet.tabColor = COLORS.cyan;
versionSheet.tabColor = COLORS.mint;
protocolSheet.tabColor = COLORS.gray;

function styleTitle(sheet, title, subtitle = null) {
  sheet.getRange("A2").values = [[title]];
  sheet.getRange("A2").format.font = { name: FONT, size: 15, bold: true, color: COLORS.dark };
  sheet.getRange("A3:P3").format.borders = { bottom: { style: "thin", color: COLORS.navy } };
  if (subtitle) {
    sheet.getRange("A3").values = [[subtitle]];
    sheet.getRange("A3").format.font = { name: FONT, size: 9, italic: true, color: COLORS.gray };
    sheet.getRange("A3:P3").format.borders = { bottom: { style: "thin", color: COLORS.grid } };
  }
}

function styleHeader(range) {
  range.format.fill = COLORS.navy;
  range.format.font = { name: FONT, size: 10, bold: true, color: COLORS.white };
  range.format.horizontalAlignment = "center";
  range.format.verticalAlignment = "center";
  range.format.wrapText = true;
  range.format.borders = { preset: "outside", style: "thin", color: COLORS.navy };
  range.format.rowHeight = 30;
}

function styleBody(range) {
  range.format.borders = { insideHorizontal: { style: "thin", color: COLORS.grid } };
  range.format.verticalAlignment = "center";
}

function writeTitleAndTable(sheet, title, headers, rows, address, tableName) {
  const start = address.match(/^([A-Z]+)(\d+)$/);
  const startRow = Number(start[2]);
  const startColLetters = start[1];
  const colToNumber = (letters) => letters.split("").reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0);
  const numberToCol = (n) => {
    let s = "";
    while (n > 0) { n -= 1; s = String.fromCharCode(65 + (n % 26)) + s; n = Math.floor(n / 26); }
    return s;
  };
  const startCol = colToNumber(startColLetters);
  const endCol = startCol + headers.length - 1;
  const endRow = startRow + rows.length;
  const rangeAddress = `${startColLetters}${startRow}:${numberToCol(endCol)}${endRow}`;
  sheet.getRange(`${startColLetters}${startRow - 2}`).values = [[title]];
  sheet.getRange(`${startColLetters}${startRow - 2}`).format.font = { name: FONT, size: 11, bold: true, color: COLORS.dark };
  sheet.getRange(rangeAddress).values = [headers, ...rows];
  styleHeader(sheet.getRange(`${startColLetters}${startRow}:${numberToCol(endCol)}${startRow}`));
  styleBody(sheet.getRange(`${startColLetters}${startRow + 1}:${numberToCol(endCol)}${endRow}`));
  const table = sheet.tables.add(rangeAddress, true, tableName);
  table.style = "TableStyleMedium2";
  table.showBandedRows = true;
  return { startRow, endRow, startCol, endCol, rangeAddress };
}

// 全模型与历史版本数据整合
const latestModelKey = "mindloom-merged-final-dpo3";
const latestOverall = { model: latestModelKey, ...textSummary.overall, truncated_records: textPredictions.filter((r) => r.input_truncated).length };
const latestByDataset = Object.entries(textSummary.by_dataset).map(([dataset, metrics]) => ({
  dataset,
  model: latestModelKey,
  ...metrics,
  truncated_records: textPredictions.filter((r) => r.dataset === dataset && r.input_truncated).length,
}));
const allOverall = [...historicalText.overall, latestOverall]
  .sort((a, b) => b.case_macro_joint_accuracy - a.case_macro_joint_accuracy);
const allTextLong = [
  ...historicalText.overall.map((r) => ({ scope: "总体", ...r })),
  ...historicalText.by_dataset.map((r) => ({ scope: datasetLabel(r.dataset), ...r })),
  { scope: "总体", ...latestOverall },
  ...latestByDataset.map((r) => ({ scope: datasetLabel(r.dataset), ...r })),
].sort((a, b) => {
  const modelDiff = allOverall.findIndex((r) => r.model === a.model) - allOverall.findIndex((r) => r.model === b.model);
  if (modelDiff !== 0) return modelDiff;
  return ["总体", "PsyDT", "AVEC2014", "AVEC2017", "CMDC", "DVLOG"].indexOf(a.scope) - ["总体", "PsyDT", "AVEC2014", "AVEC2017", "CMDC", "DVLOG"].indexOf(b.scope);
});

const allMmRows = [];
for (const [dataset, models] of Object.entries(historicalMm.primary_results)) {
  for (const [model, r] of Object.entries(models)) allMmRows.push({ dataset, model, ...r, source: "历史汇总" });
}
for (const [dataset, models] of Object.entries(pairedSummary.primary_results)) {
  const r = models[latestModelKey];
  allMmRows.push({ dataset, model: latestModelKey, ...r, source: "最新 DPO3" });
}
const mmCoverage = new Map();
for (const r of allMmRows) {
  if (!mmCoverage.has(r.model)) mmCoverage.set(r.model, new Map());
  mmCoverage.get(r.model).set(datasetLabel(r.dataset), r);
}

styleTitle(modelOverview, "全部模型与 MindLoom 历史版本", "文本主指标按病例宏平均联合准确率排序；多模态差值为 Text + media 减 Text-only");
const modelOverviewRows = allOverall.map((r, i) => {
  const mm = mmCoverage.get(r.model);
  const getDelta = (dataset) => mm?.get(dataset)?.paired_delta?.joint_accuracy ?? null;
  return [
    i + 1,
    modelLabel(r.model),
    modelGroup(r.model),
    r.case_macro_joint_accuracy,
    r.case_macro_diagnosis_accuracy,
    r.case_macro_treatment_accuracy,
    mm ? `${mm.size}/3` : "未评测",
    getDelta("AVEC2014"),
    getDelta("AVEC2017"),
    getDelta("CMDC"),
  ];
});
writeTitleAndTable(modelOverview, "模型总表", ["文本排名", "模型", "类型", "文本联合", "文本诊断", "文本治疗", "多模态覆盖", "AVEC2014 差值", "AVEC2017 差值", "CMDC 差值"], modelOverviewRows, "A6", "AllModelOverviewTable");
modelOverview.getRange(`D7:F${modelOverviewRows.length + 6}`).format.numberFormat = "0.00%";
modelOverview.getRange(`H7:J${modelOverviewRows.length + 6}`).format.numberFormat = "+0.00%;-0.00%;0.00%";
for (const col of ["H", "I", "J"]) {
  modelOverview.getRange(`${col}7:${col}${modelOverviewRows.length + 6}`).conditionalFormats.add("cellIs", { operator: "greaterThan", formula: 0, format: { fill: COLORS.paleCoral, font: { color: COLORS.coral, bold: true } } });
  modelOverview.getRange(`${col}7:${col}${modelOverviewRows.length + 6}`).conditionalFormats.add("cellIs", { operator: "lessThan", formula: 0, format: { fill: COLORS.paleMint, font: { color: COLORS.mint, bold: true } } });
}
modelOverview.getRange(`A7:J${modelOverviewRows.length + 6}`).conditionalFormats.addCustom("=$C7=\"MindLoom 最新版本\"", { fill: COLORS.paleCoral, font: { bold: true, color: COLORS.dark } });
modelOverview.getRange("A1:A25").format.columnWidth = 10;
modelOverview.getRange("B1:B25").format.columnWidth = 25;
modelOverview.getRange("C1:C25").format.columnWidth = 20;
modelOverview.getRange("D1:J25").format.columnWidth = 16;
modelOverview.freezePanes.freezeRows(6);

modelOverview.getRange("L6:M20").values = [
  ["模型", "文本联合"],
  ...allOverall.map((r) => [modelLabel(r.model), r.case_macro_joint_accuracy]),
];
modelOverview.getRange("M7:M20").format.numberFormat = "0.00%";
const allModelChart = modelOverview.charts.add("bar", modelOverview.getRange("L6:M20"));
allModelChart.title = "文本评测总体排名";
allModelChart.titleTextStyle.typeface = FONT;
allModelChart.titleTextStyle.fontSize = 12;
allModelChart.hasLegend = false;
allModelChart.xAxis = { textStyle: { typeface: FONT, fontSize: 8 } };
allModelChart.yAxis = { numberFormatCode: "0%", numberFormatSourceLinked: false, textStyle: { typeface: FONT, fontSize: 9 } };
allModelChart.setPosition("L5", "T22");
if (allModelChart.series.items[0]) allModelChart.series.items[0].fill = COLORS.blue;

styleTitle(allTextSheet, "全模型文本评测结果", "14 个模型/版本；总体与五个数据集使用同一文本评测协议");
const allTextRows = allTextLong.map((r) => [
  modelLabel(r.model), modelGroup(r.model), r.scope, r.records, r.cases,
  r.diagnosis_accuracy, r.treatment_accuracy, r.conditional_treatment_accuracy, r.joint_accuracy,
  r.case_macro_diagnosis_accuracy, r.case_macro_treatment_accuracy, r.case_macro_joint_accuracy,
  r.diagnosis_parse_failure_rate, r.treatment_parse_failure_rate, r.api_failure_rate,
  r.median_stage_latency_seconds, r.truncated_records ?? null,
]);
writeTitleAndTable(allTextSheet, "汇总与分数据集结果", [
  "模型", "类型", "范围", "记录数", "病例数", "诊断准确率", "治疗准确率", "条件治疗准确率", "联合准确率",
  "病例宏平均诊断", "病例宏平均治疗", "病例宏平均联合", "诊断解析失败率", "治疗解析失败率", "API失败率", "阶段中位延迟（秒）", "截断记录数",
], allTextRows, "A6", "AllModelTextTable");
allTextSheet.getRange(`F7:O${allTextRows.length + 6}`).format.numberFormat = "0.00%";
allTextSheet.getRange(`P7:P${allTextRows.length + 6}`).format.numberFormat = "0.000";
allTextSheet.getRange(`A7:Q${allTextRows.length + 6}`).conditionalFormats.addCustom("=$B7=\"MindLoom 最新版本\"", { fill: COLORS.paleCoral, font: { bold: true, color: COLORS.dark } });
allTextSheet.getRange("A1:A100").format.columnWidth = 25;
allTextSheet.getRange("B1:B100").format.columnWidth = 20;
allTextSheet.getRange("C1:C100").format.columnWidth = 13;
allTextSheet.getRange("D1:E100").format.columnWidth = 10;
allTextSheet.getRange("F1:O100").format.columnWidth = 15;
allTextSheet.getRange("P1:P100").format.columnWidth = 18;
allTextSheet.getRange("Q1:Q100").format.columnWidth = 13;
allTextSheet.freezePanes.freezeRows(6);
allTextSheet.freezePanes.freezeColumns(3);

styleTitle(allMmSheet, "全模型多模态配对结果", "严格同病例配对；仅有可用图像输入能力且完成评测的模型列入本表");
const allMmDisplayRows = allMmRows
  .sort((a, b) => {
    const d = ["avec2014", "avec2017_daicwoz_reclip", "cmdc"].indexOf(a.dataset) - ["avec2014", "avec2017_daicwoz_reclip", "cmdc"].indexOf(b.dataset);
    if (d !== 0) return d;
    return allOverall.findIndex((r) => r.model === a.model) - allOverall.findIndex((r) => r.model === b.model);
  })
  .map((r) => [
    modelLabel(r.model), modelGroup(r.model), datasetLabel(r.dataset), r.available_modality.records, r.condition,
    r.paired_text_only.diagnosis_accuracy, r.available_modality.diagnosis_accuracy, r.paired_delta.diagnosis_accuracy,
    r.paired_text_only.treatment_accuracy, r.available_modality.treatment_accuracy, r.paired_delta.treatment_accuracy,
    r.paired_text_only.joint_accuracy, r.available_modality.joint_accuracy, r.paired_delta.joint_accuracy, r.source,
  ]);
writeTitleAndTable(allMmSheet, "严格配对主结果", [
  "模型", "类型", "数据集", "配对数", "媒体条件", "Text-only 诊断", "Text + media 诊断", "诊断差值",
  "Text-only 治疗", "Text + media 治疗", "治疗差值", "Text-only 联合", "Text + media 联合", "联合差值", "结果来源",
], allMmDisplayRows, "A6", "AllModelMultimodalTable");
allMmSheet.getRange(`F7:N${allMmDisplayRows.length + 6}`).format.numberFormat = "0.00%";
for (const col of ["H", "K", "N"]) {
  allMmSheet.getRange(`${col}7:${col}${allMmDisplayRows.length + 6}`).conditionalFormats.add("cellIs", { operator: "greaterThan", formula: 0, format: { fill: COLORS.paleCoral, font: { color: COLORS.coral, bold: true } } });
  allMmSheet.getRange(`${col}7:${col}${allMmDisplayRows.length + 6}`).conditionalFormats.add("cellIs", { operator: "lessThan", formula: 0, format: { fill: COLORS.paleMint, font: { color: COLORS.mint, bold: true } } });
}
allMmSheet.getRange(`A7:O${allMmDisplayRows.length + 6}`).conditionalFormats.addCustom("=$B7=\"MindLoom 最新版本\"", { fill: COLORS.paleCoral, font: { bold: true, color: COLORS.dark } });
allMmSheet.getRange("A1:A50").format.columnWidth = 25;
allMmSheet.getRange("B1:B50").format.columnWidth = 20;
allMmSheet.getRange("C1:D50").format.columnWidth = 13;
allMmSheet.getRange("E1:E50").format.columnWidth = 38;
allMmSheet.getRange("F1:N50").format.columnWidth = 15;
allMmSheet.getRange("O1:O50").format.columnWidth = 13;
allMmSheet.freezePanes.freezeRows(6);
allMmSheet.freezePanes.freezeColumns(3);

// 文本结果
styleTitle(textSheet, "文本问答评测结果", "诊断与治疗两阶段选择题；主指标为病例宏平均联合准确率");
const textHeaders = [
  "范围", "记录数", "病例数", "诊断准确率", "治疗准确率", "条件治疗准确率", "联合准确率",
  "病例宏平均诊断", "病例宏平均治疗", "病例宏平均联合", "诊断解析失败率", "治疗解析失败率", "API失败率", "阶段中位延迟（秒）",
];
const textSourceRows = [["总体", textSummary.overall], ...Object.entries(textSummary.by_dataset).map(([k, v]) => [datasetLabel(k), v])];
const textRows = textSourceRows.map(([label, v]) => [
  label, v.records, v.cases, pct(v.diagnosis_accuracy), pct(v.treatment_accuracy), pct(v.conditional_treatment_accuracy), pct(v.joint_accuracy),
  pct(v.case_macro_diagnosis_accuracy), pct(v.case_macro_treatment_accuracy), pct(v.case_macro_joint_accuracy),
  pct(v.diagnosis_parse_failure_rate), pct(v.treatment_parse_failure_rate), pct(v.api_failure_rate), v.median_stage_latency_seconds,
]);
writeTitleAndTable(textSheet, "汇总", textHeaders, textRows, "A6", "TextResultsTable");
textSheet.getRange("D7:M12").format.numberFormat = "0.00%";
textSheet.getRange("N7:N12").format.numberFormat = "0.000";
textSheet.getRange("A7:A12").format.font = { name: FONT, bold: true, color: COLORS.dark };
textSheet.getRange("A7:N7").format.fill = COLORS.paleBlue;
textSheet.freezePanes.freezeRows(6);
textSheet.getRange("A1:A12").format.columnWidth = 16;
textSheet.getRange("B1:C12").format.columnWidth = 10;
textSheet.getRange("D1:M12").format.columnWidth = 15;
textSheet.getRange("N1:N12").format.columnWidth = 18;

// 多模态严格配对结果
styleTitle(mmSheet, "多模态输入增益评测", "同病例比较 Text-only 与 Text + media；仅 174 条严格配对记录进入主结果");
const pairedRows = Object.entries(pairedSummary.primary_results).map(([dataset, modelBlock]) => {
  const r = modelBlock["mindloom-merged-final-dpo3"];
  return [
    datasetLabel(dataset), r.available_modality.records, r.condition,
    pct(r.paired_text_only.diagnosis_accuracy), pct(r.available_modality.diagnosis_accuracy), pp(r.paired_delta.diagnosis_accuracy),
    pct(r.paired_text_only.treatment_accuracy), pct(r.available_modality.treatment_accuracy), pp(r.paired_delta.treatment_accuracy),
    pct(r.paired_text_only.joint_accuracy), pct(r.available_modality.joint_accuracy), pp(r.paired_delta.joint_accuracy),
    dataset === "avec2014" ? 1 : 0,
  ];
});
const pairedHeaders = [
  "数据集", "严格配对数", "媒体条件", "Text-only 诊断", "Text + media 诊断", "诊断差值",
  "Text-only 治疗", "Text + media 治疗", "治疗差值", "Text-only 联合", "Text + media 联合", "联合差值", "排除的部分媒体记录",
];
writeTitleAndTable(mmSheet, "严格配对主结果", pairedHeaders, pairedRows, "A6", "MultimodalPairedTable");
mmSheet.getRange("D7:L9").format.numberFormat = "0.00%";
mmSheet.getRange("F7:F9").conditionalFormats.add("cellIs", { operator: "greaterThan", formula: 0, format: { font: { color: COLORS.coral, bold: true } } });
mmSheet.getRange("F7:F9").conditionalFormats.add("cellIs", { operator: "lessThan", formula: 0, format: { font: { color: COLORS.mint, bold: true } } });
mmSheet.getRange("I7:I9").conditionalFormats.add("cellIs", { operator: "greaterThan", formula: 0, format: { font: { color: COLORS.coral, bold: true } } });
mmSheet.getRange("I7:I9").conditionalFormats.add("cellIs", { operator: "lessThan", formula: 0, format: { font: { color: COLORS.mint, bold: true } } });
mmSheet.getRange("L7:L9").conditionalFormats.add("cellIs", { operator: "greaterThan", formula: 0, format: { font: { color: COLORS.coral, bold: true } } });
mmSheet.getRange("L7:L9").conditionalFormats.add("cellIs", { operator: "lessThan", formula: 0, format: { font: { color: COLORS.mint, bold: true } } });
mmSheet.getRange("A12:M14").values = [
  ["补充条件", "记录数", "诊断准确率", "治疗准确率", "条件治疗准确率", "联合准确率", null, null, null, null, null, null, null],
  ["AVEC2014 部分媒体来源", 1, 0, 0, null, 0, null, null, null, null, null, null, null],
  ["说明", "该记录媒体来源不完整，保留在明细中，但不计入严格配对主结果。", null, null, null, null, null, null, null, null, null, null, null],
];
styleHeader(mmSheet.getRange("A12:F12"));
mmSheet.getRange("C13:F13").format.numberFormat = "0.00%";
mmSheet.getRange("A13:F14").format.fill = COLORS.paleGray;
mmSheet.getRange("B14:F14").merge();
mmSheet.getRange("B14").format.wrapText = true;
mmSheet.freezePanes.freezeRows(6);
mmSheet.getRange("A1:A14").format.columnWidth = 14;
mmSheet.getRange("B1:B14").format.columnWidth = 12;
mmSheet.getRange("C1:C14").format.columnWidth = 36;
mmSheet.getRange("D1:M14").format.columnWidth = 15;

// 版本对比
styleTitle(versionSheet, "MindLoom 版本评测对比", "四个版本使用相同协议与相同记录集合；v9 缺少历史评估脚本不可变哈希");
const versions = ["MindLoom v9", "v10 Parent", "v10 4-State", "Latest (DPO3)"];
const textDatasets = ["Overall", "PsyDT", "AVEC2014", "AVEC2017", "CMDC", "DVLOG"];
const textWideRows = textDatasets.map((dataset) => {
  const candidates = versionRows.filter((r) => r.evaluation === "text_only" && r.dataset === dataset);
  const n = Number(candidates[0]?.n ?? 0);
  return [dataset === "Overall" ? "总体" : dataset, n, ...versions.map((v) => Number(candidates.find((r) => r.version === v)?.joint_accuracy_percent ?? 0) / 100)];
});
writeTitleAndTable(versionSheet, "文本评测：病例宏平均联合准确率", ["数据集", "病例数", ...versions], textWideRows, "A6", "VersionTextTable");
versionSheet.getRange("C7:F12").format.numberFormat = "0.00%";
versionSheet.getRange("A7:F7").format.fill = COLORS.paleBlue;

const mmWideRows = [];
for (const dataset of ["AVEC2014", "AVEC2017", "CMDC"]) {
  for (const version of versions) {
    const candidates = versionRows.filter((r) => r.evaluation === "multimodal_paired" && r.dataset === dataset && r.version === version);
    const textOnly = candidates.find((r) => r.condition === "text_only");
    const textMedia = candidates.find((r) => r.condition === "text_media");
    mmWideRows.push([
      dataset, Number(textOnly?.n ?? textMedia?.n ?? 0), version,
      Number(textOnly?.joint_accuracy_percent ?? 0) / 100,
      Number(textMedia?.joint_accuracy_percent ?? 0) / 100,
      Number(textMedia?.paired_delta_pp ?? 0) / 100,
      `${dataset} · ${version}`,
    ]);
  }
}
writeTitleAndTable(versionSheet, "多模态评测：严格配对联合准确率", ["数据集", "配对数", "版本", "Text-only", "Text + media", "差值", "图表标签"], mmWideRows, "A17", "VersionMultimodalTable");
versionSheet.getRange("D18:F29").format.numberFormat = "0.00%";
versionSheet.getRange("F18:F29").conditionalFormats.add("cellIs", { operator: "greaterThan", formula: 0, format: { fill: COLORS.paleCoral, font: { color: COLORS.coral, bold: true } } });
versionSheet.getRange("F18:F29").conditionalFormats.add("cellIs", { operator: "lessThan", formula: 0, format: { fill: COLORS.paleMint, font: { color: COLORS.mint, bold: true } } });
versionSheet.getRange("A1:A29").format.columnWidth = 14;
versionSheet.getRange("B1:B29").format.columnWidth = 10;
versionSheet.getRange("C1:C29").format.columnWidth = 18;
versionSheet.getRange("D1:F29").format.columnWidth = 15;
versionSheet.getRange("G1:G29").format.columnWidth = 30;
versionSheet.getRange("S17:U29").values = [
  ["图表标签", "正向增益", "负向收益"],
  ...mmWideRows.map((r) => [r[6], r[5] > 0 ? r[5] : null, r[5] < 0 ? r[5] : null]),
];

const versionTextChart = versionSheet.charts.add("bar", [
  versionSheet.getRange("A6:A12"),
  versionSheet.getRange("C6:C12"),
  versionSheet.getRange("D6:D12"),
  versionSheet.getRange("E6:E12"),
  versionSheet.getRange("F6:F12"),
]);
versionTextChart.title = "文本联合准确率（病例宏平均）";
versionTextChart.titleTextStyle.typeface = FONT;
versionTextChart.titleTextStyle.fontSize = 12;
versionTextChart.legend = { position: "top", textStyle: { typeface: FONT, fontSize: 9 } };
versionTextChart.xAxis = { textStyle: { typeface: FONT, fontSize: 9 } };
versionTextChart.yAxis = { numberFormatCode: "0%", numberFormatSourceLinked: false, textStyle: { typeface: FONT, fontSize: 9 } };
versionTextChart.setPosition("I5", "Q18");
const chartPalette = [COLORS.blue, COLORS.cyan, COLORS.mint, COLORS.coral];
versionTextChart.series.items.forEach((s, i) => { s.fill = chartPalette[i % chartPalette.length]; });

const mmDeltaChart = versionSheet.charts.add("bar", [versionSheet.getRange("S17:S29"), versionSheet.getRange("T17:T29"), versionSheet.getRange("U17:U29")]);
mmDeltaChart.title = "多模态联合准确率差值";
mmDeltaChart.titleTextStyle.typeface = FONT;
mmDeltaChart.titleTextStyle.fontSize = 12;
mmDeltaChart.legend = { position: "top", textStyle: { typeface: FONT, fontSize: 9 } };
mmDeltaChart.xAxis = { textStyle: { typeface: FONT, fontSize: 8 } };
mmDeltaChart.yAxis = { numberFormatCode: "+0%;-0%;0%", numberFormatSourceLinked: false, textStyle: { typeface: FONT, fontSize: 9 } };
mmDeltaChart.setPosition("I20", "Q38");
if (mmDeltaChart.series.items[0]) mmDeltaChart.series.items[0].fill = COLORS.coral;
if (mmDeltaChart.series.items[1]) mmDeltaChart.series.items[1].fill = COLORS.mint;

// 文本明细
styleTitle(textDetail, "文本评测逐条结果", "正确性列由答案与预测值公式计算；1 为正确，0 为错误");
const textDetailHeaders = [
  "协议", "模型", "数据集", "记录ID", "病例ID", "诊断答案", "诊断预测", "诊断正确", "治疗答案", "治疗预测", "治疗正确", "联合正确",
  "诊断API成功", "治疗API成功", "诊断延迟（秒）", "治疗延迟（秒）", "诊断提示tokens", "诊断生成tokens", "治疗提示tokens", "治疗生成tokens",
  "诊断尝试次数", "治疗尝试次数", "输入截断", "最大字符数", "响应模型",
];
const textDetailRows = textPredictions.map((r) => [
  r.protocol, r.model_name, datasetLabel(r.dataset), r.record_id, r.case_id, r.diagnosis_answer, r.diagnosis_prediction, null,
  r.treatment_answer, r.treatment_prediction, null, null, Boolean(r.diagnosis_call?.ok), Boolean(r.treatment_call?.ok),
  r.diagnosis_call?.latency_seconds ?? null, r.treatment_call?.latency_seconds ?? null,
  r.diagnosis_call?.usage?.prompt_tokens ?? null, r.diagnosis_call?.usage?.completion_tokens ?? null,
  r.treatment_call?.usage?.prompt_tokens ?? null, r.treatment_call?.usage?.completion_tokens ?? null,
  r.diagnosis_call?.attempts ?? null, r.treatment_call?.attempts ?? null, Boolean(r.input_truncated), r.max_chars ?? null,
  r.diagnosis_call?.response_model ?? r.treatment_call?.response_model ?? null,
]);
textDetail.getRange(`A5:Y${textDetailRows.length + 5}`).values = [textDetailHeaders, ...textDetailRows];
styleHeader(textDetail.getRange("A5:Y5"));
styleBody(textDetail.getRange(`A6:Y${textDetailRows.length + 5}`));
textDetail.getRange("H6").formulas = [["=IF(F6=G6,1,0)"]];
textDetail.getRange(`H6:H${textDetailRows.length + 5}`).fillDown();
textDetail.getRange("K6").formulas = [["=IF(I6=J6,1,0)"]];
textDetail.getRange(`K6:K${textDetailRows.length + 5}`).fillDown();
textDetail.getRange("L6").formulas = [["=IF(AND(H6=1,K6=1),1,0)"]];
textDetail.getRange(`L6:L${textDetailRows.length + 5}`).fillDown();
const textDetailTable = textDetail.tables.add(`A5:Y${textDetailRows.length + 5}`, true, "TextDetailTable");
textDetailTable.style = "TableStyleMedium2";
textDetailTable.showBandedRows = true;
textDetail.freezePanes.freezeRows(5);
textDetail.freezePanes.freezeColumns(5);
textDetail.getRange(`H6:H${textDetailRows.length + 5}`).format.numberFormat = "0";
textDetail.getRange(`K6:L${textDetailRows.length + 5}`).format.numberFormat = "0";
textDetail.getRange(`O6:P${textDetailRows.length + 5}`).format.numberFormat = "0.000";
textDetail.getRange(`A1:B${textDetailRows.length + 5}`).format.columnWidth = 34;
textDetail.getRange(`C1:C${textDetailRows.length + 5}`).format.columnWidth = 14;
textDetail.getRange(`D1:E${textDetailRows.length + 5}`).format.columnWidth = 22;
textDetail.getRange(`F1:N${textDetailRows.length + 5}`).format.columnWidth = 12;
textDetail.getRange(`O1:P${textDetailRows.length + 5}`).format.columnWidth = 14;
textDetail.getRange(`Q1:Y${textDetailRows.length + 5}`).format.columnWidth = 14;

// 多模态明细
styleTitle(mmDetail, "多模态评测逐条结果", "含媒体完整性字段；部分媒体记录可在“媒体状态”列筛选");
const mmDetailHeaders = [
  "协议", "模型", "数据集", "记录ID", "病例ID", "媒体条件", "媒体数", "媒体状态", "缺失来源视频数", "诊断答案", "诊断预测", "诊断正确",
  "治疗答案", "治疗预测", "治疗正确", "联合正确", "诊断API成功", "治疗API成功", "诊断延迟（秒）", "治疗延迟（秒）",
  "诊断提示tokens", "诊断生成tokens", "治疗提示tokens", "治疗生成tokens", "诊断尝试次数", "治疗尝试次数", "输入截断", "已选媒体文件",
];
const mmDetailRows = mmPredictions.map((r) => [
  r.protocol, r.model_name, datasetLabel(r.dataset), r.record_id, r.case_id, r.condition, r.media_count,
  r.media_metadata?.media_status ?? null, r.media_metadata?.missing_source_videos?.length ?? 0,
  r.diagnosis_answer, r.diagnosis_prediction, null, r.treatment_answer, r.treatment_prediction, null, null,
  Boolean(r.diagnosis_call?.ok), Boolean(r.treatment_call?.ok), r.diagnosis_call?.latency_seconds ?? null, r.treatment_call?.latency_seconds ?? null,
  r.diagnosis_call?.usage?.prompt_tokens ?? null, r.diagnosis_call?.usage?.completion_tokens ?? null,
  r.treatment_call?.usage?.prompt_tokens ?? null, r.treatment_call?.usage?.completion_tokens ?? null,
  r.diagnosis_call?.attempts ?? null, r.treatment_call?.attempts ?? null, Boolean(r.input_truncated),
  (r.media_metadata?.selected_frames ?? []).join("; "),
]);
mmDetail.getRange(`A5:AB${mmDetailRows.length + 5}`).values = [mmDetailHeaders, ...mmDetailRows];
styleHeader(mmDetail.getRange("A5:AB5"));
styleBody(mmDetail.getRange(`A6:AB${mmDetailRows.length + 5}`));
mmDetail.getRange("L6").formulas = [["=IF(J6=K6,1,0)"]];
mmDetail.getRange(`L6:L${mmDetailRows.length + 5}`).fillDown();
mmDetail.getRange("O6").formulas = [["=IF(M6=N6,1,0)"]];
mmDetail.getRange(`O6:O${mmDetailRows.length + 5}`).fillDown();
mmDetail.getRange("P6").formulas = [["=IF(AND(L6=1,O6=1),1,0)"]];
mmDetail.getRange(`P6:P${mmDetailRows.length + 5}`).fillDown();
const mmDetailTable = mmDetail.tables.add(`A5:AB${mmDetailRows.length + 5}`, true, "MultimodalDetailTable");
mmDetailTable.style = "TableStyleMedium2";
mmDetailTable.showBandedRows = true;
mmDetail.freezePanes.freezeRows(5);
mmDetail.freezePanes.freezeColumns(5);
mmDetail.getRange(`L6:L${mmDetailRows.length + 5}`).format.numberFormat = "0";
mmDetail.getRange(`O6:P${mmDetailRows.length + 5}`).format.numberFormat = "0";
mmDetail.getRange(`S6:T${mmDetailRows.length + 5}`).format.numberFormat = "0.000";
mmDetail.getRange(`A1:B${mmDetailRows.length + 5}`).format.columnWidth = 34;
mmDetail.getRange(`C1:C${mmDetailRows.length + 5}`).format.columnWidth = 14;
mmDetail.getRange(`D1:E${mmDetailRows.length + 5}`).format.columnWidth = 22;
mmDetail.getRange(`F1:F${mmDetailRows.length + 5}`).format.columnWidth = 38;
mmDetail.getRange(`G1:AA${mmDetailRows.length + 5}`).format.columnWidth = 13;
mmDetail.getRange(`AB1:AB${mmDetailRows.length + 5}`).format.columnWidth = 46;

// 协议与来源
styleTitle(protocolSheet, "评测协议与来源", "结果冻结日期：2026-09-17；工作簿生成日期：2026-09-20");
protocolSheet.getRange("A5:B11").values = [
  ["项目", "内容"],
  ["模型", "MindLoom latest DPO3"],
  ["检查点标识", "merged_final_dpo3"],
  ["文本协议", textSummary.protocol],
  ["多模态协议", pairedSummary.protocol],
  ["开放咨询", "未评测（按本次范围暂不测）"],
  ["证据边界", "当前版本及两个 v10 版本明确使用同一评估脚本路径。v9 历史产物的协议、结构、记录集合、金标准、输入条件和媒体选择一致，但当时未保存评估脚本的不可变哈希。"],
];
styleHeader(protocolSheet.getRange("A5:B5"));
styleBody(protocolSheet.getRange("A6:B11"));
protocolSheet.getRange("B11").format.wrapText = true;
protocolSheet.getRange("B11").format.rowHeight = 54;

const auditRows = versions.map((display) => {
  const key = display === "MindLoom v9" ? "v9" : display === "v10 Parent" ? "v10_parent" : display === "v10 4-State" ? "v10_4state" : "current_dpo3";
  return [
    display,
    audit.text_row_audit[key].rows,
    audit.text_row_audit[key].same_key_set_as_v9,
    audit.multimodal_row_audit[key].rows,
    audit.strict_multimodal_row_audit[key].rows,
    audit.multimodal_row_audit[key].same_key_set_as_v9,
  ];
});
writeTitleAndTable(protocolSheet, "跨版本记录一致性审计", ["版本", "文本行数", "文本键集合一致", "多模态行数", "严格配对行数", "多模态键集合一致"], auditRows, "A15", "ProtocolAuditTable");

const sourceRows = [
  ["文本汇总", "model_comparison_merged_final_dpo3_20260917/results/text/mindloom-merged-final-dpo3/summary.json"],
  ["文本逐条预测", "model_comparison_merged_final_dpo3_20260917/results/text/mindloom-merged-final-dpo3/predictions.jsonl"],
  ["多模态汇总", "model_comparison_merged_final_dpo3_20260917/results/multimodal/mindloom-merged-final-dpo3/summary.json"],
  ["多模态逐条预测", "model_comparison_merged_final_dpo3_20260917/results/multimodal/mindloom-merged-final-dpo3/predictions.jsonl"],
  ["严格配对汇总", "model_comparison_merged_final_dpo3_20260917/results/multimodal/final_report/summary.json"],
  ["跨版本协议审计", "model_comparison_merged_final_dpo3_20260917/results/cross_version_protocol_audit.json"],
  ["版本对比源数据", "model_comparison_merged_final_dpo3_20260917/figure_version_comparison/outputs/source_data.csv"],
  ["历史全模型文本汇总", "model_comparison_v10_mindloom_supplement/results/text/comparison_summary.json"],
  ["历史全模型文本表", "model_comparison_v10_mindloom_supplement/results/text/by_dataset.csv"],
  ["历史全模型多模态汇总", "model_comparison_v10_mindloom_supplement/results/multimodal/summary.json"],
];
writeTitleAndTable(protocolSheet, "源文件清单（相对 E:\\data expand\\ref）", ["用途", "相对路径"], sourceRows, "A24", "SourceFilesTable");
const scriptRows = Object.entries(audit.script_files_current).map(([p, meta]) => [path.posix.basename(p), meta.sha256, meta.size]);
writeTitleAndTable(protocolSheet, "当前评估脚本哈希", ["文件", "SHA-256", "字节数"], scriptRows, "A40", "ScriptHashTable");
protocolSheet.getRange("A1:A45").format.columnWidth = 24;
protocolSheet.getRange("B1:B45").format.columnWidth = 86;
protocolSheet.getRange("C1:F45").format.columnWidth = 18;
protocolSheet.freezePanes.freezeRows(5);

// 概览（公式链接到结果页）
styleTitle(overview, "MindLoom 最新评测结果", "模型：merged_final_dpo3；文本与多模态评测已完成，开放咨询未评测");
overview.getRange("A5:D5").values = [["文本主指标", "文本规模", "多模态严格配对", "开放咨询"]];
styleHeader(overview.getRange("A5:D5"));
overview.getRange("A6").formulas = [["='文本结果'!J7"]];
overview.getRange("B6").formulas = [["='文本结果'!C7"]];
overview.getRange("C6").formulas = [["=SUM('多模态配对'!B7:B9)"]];
overview.getRange("D6").values = [["未评测"]];
overview.getRange("A6:D6").format.font = { name: FONT, size: 15, bold: true, color: COLORS.dark };
overview.getRange("A6:D6").format.horizontalAlignment = "center";
overview.getRange("A6:D6").format.rowHeight = 34;
overview.getRange("A6").format.numberFormat = "0.00%";
overview.getRange("A7:D7").values = [["病例宏平均联合准确率", "593 病例 / 876 条记录", "49 + 47 + 78", "按本次范围暂不测"]];
overview.getRange("A7:D7").format.font = { name: FONT, size: 9, italic: true, color: COLORS.gray };
overview.getRange("A7:D7").format.horizontalAlignment = "center";
overview.getRange("A5:A7").format.fill = COLORS.paleBlue;
overview.getRange("B5:B7").format.fill = COLORS.paleGray;
overview.getRange("C5:C7").format.fill = COLORS.paleMint;
overview.getRange("D5:D7").format.fill = COLORS.paleCoral;

overview.getRange("A10:E16").values = [
  ["数据集", "病例数", "病例宏平均联合", "病例宏平均诊断", "病例宏平均治疗"],
  ...textRows.map((r) => [r[0], r[2], r[9], r[7], r[8]]),
];
styleHeader(overview.getRange("A10:E10"));
styleBody(overview.getRange("A11:E16"));
overview.getRange("C11:E16").format.numberFormat = "0.00%";
overview.getRange("A11:E11").format.fill = COLORS.paleBlue;

overview.getRange("A28:F31").values = [
  ["数据集", "严格配对数", "Text-only 联合", "Text + media 联合", "联合差值", "媒体类型"],
  ...pairedRows.map((r) => [r[0], r[1], r[9], r[10], r[11], r[2]]),
];
styleHeader(overview.getRange("A28:F28"));
styleBody(overview.getRange("A29:F31"));
overview.getRange("C29:E31").format.numberFormat = "0.00%";
overview.getRange("E29:E31").conditionalFormats.add("cellIs", { operator: "greaterThan", formula: 0, format: { fill: COLORS.paleCoral, font: { color: COLORS.coral, bold: true } } });
overview.getRange("E29:E31").conditionalFormats.add("cellIs", { operator: "lessThan", formula: 0, format: { fill: COLORS.paleMint, font: { color: COLORS.mint, bold: true } } });

overview.getRange("A35:B40").values = [
  ["评测范围", "说明"],
  ["文本问答", "同一病例分两阶段输出诊断选项和治疗选项；联合正确要求两阶段均正确。"],
  ["多模态增益", "同病例配对比较 Text-only 与 Text + media；差值为后者减前者。"],
  ["严格配对", "AVEC2014 的 1 条部分媒体记录保留在明细，但不计入主结果。"],
  ["跨版本可比性", "四版本协议、记录集合、顺序、金标准与媒体选择一致。v9 未保存历史脚本不可变哈希。"],
  ["结果精度", "工作簿显示两位小数，底层单元格保留原始数值精度。"],
];
overview.getRange("B35:F35").merge();
for (let row = 36; row <= 40; row += 1) overview.getRange(`B${row}:F${row}`).merge();
styleHeader(overview.getRange("A35:F35"));
styleBody(overview.getRange("A36:F40"));
overview.getRange("B36:B40").format.wrapText = true;
overview.getRange("B36:B40").format.rowHeight = 30;

const textChart = overview.charts.add("bar", [overview.getRange("A10:A16"), overview.getRange("C10:C16")]);
textChart.title = "文本联合准确率";
textChart.titleTextStyle.typeface = FONT;
textChart.titleTextStyle.fontSize = 12;
textChart.hasLegend = false;
textChart.xAxis = { textStyle: { typeface: FONT, fontSize: 9 } };
textChart.yAxis = { numberFormatCode: "0%", numberFormatSourceLinked: false, textStyle: { typeface: FONT, fontSize: 9 } };
textChart.setPosition("H9", "P24");
if (textChart.series.items[0]) textChart.series.items[0].fill = COLORS.blue;

const pairedChart = overview.charts.add("bar", [overview.getRange("A28:A31"), overview.getRange("C28:C31"), overview.getRange("D28:D31")]);
pairedChart.title = "Text-only 与 Text + media 联合准确率";
pairedChart.titleTextStyle.typeface = FONT;
pairedChart.titleTextStyle.fontSize = 12;
pairedChart.legend = { position: "top", textStyle: { typeface: FONT, fontSize: 9 } };
pairedChart.xAxis = { textStyle: { typeface: FONT, fontSize: 9 } };
pairedChart.yAxis = { numberFormatCode: "0%", numberFormatSourceLinked: false, textStyle: { typeface: FONT, fontSize: 9 } };
pairedChart.setPosition("H27", "P42");
if (pairedChart.series.items[0]) pairedChart.series.items[0].fill = COLORS.cyan;
if (pairedChart.series.items[1]) pairedChart.series.items[1].fill = COLORS.coral;

overview.getRange("A1:A45").format.columnWidth = 18;
overview.getRange("B1:E45").format.columnWidth = 22;
overview.getRange("F1:F45").format.columnWidth = 34;

// 最终计算、验证与导出
await fs.mkdir(outputDir, { recursive: true });
await fs.mkdir(previewDir, { recursive: true });
workbook.recalculate();

const keyChecks = [
  ["概览", "A1:P42"],
  ["模型总览", "A1:T22"],
  ["全模型文本", "A1:Q28"],
  ["全模型多模态", "A1:O28"],
  ["文本结果", "A1:N12"],
  ["多模态配对", "A1:M14"],
  ["版本对比", "A1:Q38"],
  ["文本明细", "A1:Y25"],
  ["多模态明细", "A1:AB25"],
  ["协议与来源", "A1:F45"],
];

for (const [sheetName, range] of keyChecks) {
  const inspected = await workbook.inspect({
    kind: "table",
    range: `${sheetName}!${range}`,
    include: "values,formulas",
    tableMaxRows: 12,
    tableMaxCols: 12,
    maxChars: 5000,
  });
  console.log(`INSPECT ${sheetName}\n${inspected.ndjson}`);
  const preview = await workbook.render({ sheetName, range, scale: 1, format: "png" });
  await fs.writeFile(path.join(previewDir, `${sheetName}.png`), new Uint8Array(await preview.arrayBuffer()));
}

const errors = await workbook.inspect({
  kind: "match",
  searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!",
  options: { useRegex: true, maxResults: 300 },
  summary: "final formula error scan",
});
console.log(`ERROR_SCAN\n${errors.ndjson}`);

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
const reopened = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const savedCheck = await reopened.inspect({ kind: "sheet,drawing", include: "id,name,type,title", maxChars: 8000 });
console.log(`SAVED_FILE_CHECK\n${savedCheck.ndjson}`);
console.log(`OUTPUT\t${outputPath}`);
console.log(`COUNTS\ttext=${textPredictions.length}\tmultimodal=${mmPredictions.length}`);
