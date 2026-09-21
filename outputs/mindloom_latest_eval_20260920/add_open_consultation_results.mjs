import fs from "node:fs/promises";
import path from "node:path";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const outputDir = "E:\\data expand\\outputs\\mindloom_latest_eval_20260920";
const inputPath = path.join(outputDir, "MindLoom_最新评测结果_20260920.xlsx");
const tempPath = path.join(outputDir, "MindLoom_最新评测结果_20260920.updated.xlsx");
const previewDir = path.join(outputDir, "previews_open_added");
const openRoot = "E:\\data expand\\model_comparison_v11_fair_20260912\\results\\final_davenger_v2_20260920";
const summaryPath = path.join(openRoot, "summary.json");

const COLORS = {
  navy: "#294C60",
  coral: "#F4776E",
  paleBlue: "#EAF2F8",
  paleMint: "#E9F6F1",
  paleCoral: "#FDEBE9",
  paleGray: "#F4F6F8",
  gray: "#6F7C87",
  grid: "#D8E0E6",
  dark: "#1F2D36",
  white: "#FFFFFF",
};
const FONT = "Arial";

const summary = JSON.parse(await fs.readFile(summaryPath, "utf8"));
const mindloom = summary.model_summary.find((x) => x.model_name === "qwen3-omni-30b");
if (!mindloom) throw new Error("summary.json 中未找到 qwen3-omni-30b / MindLoom 结果");

const wb = await SpreadsheetFile.importXlsx(await FileBlob.load(inputPath));

function styleTitle(sheet, title, subtitle) {
  sheet.getRange("A2").values = [[title]];
  sheet.getRange("A2").format.font = { name: FONT, size: 15, bold: true, color: COLORS.dark };
  sheet.getRange("A3:H3").format.borders = { bottom: { style: "thin", color: COLORS.grid } };
  sheet.getRange("A3").values = [[subtitle]];
  sheet.getRange("A3").format.font = { name: FONT, size: 9, italic: true, color: COLORS.gray };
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

function modelLabel(name) {
  return ({
    "qwen3-omni-30b-base": "MindLoom-base",
    "qwen3.8-27b": "Qwen3.8-27B",
    "qwen3-32b": "Qwen3-32B",
    "qwen3-4b": "Qwen3-4B",
    "qwen2.5-vl-7b": "Qwen2.5-VL-7B",
    "medgemma-27b-it": "MedGemma-27B-it",
    "lingshu-32b": "Lingshu-32B",
    "hulu-med-32b": "Hulu-Med-32B",
  })[name] ?? name;
}

function decisionLabel(decision) {
  return ({
    reference_weaker: "MindLoom 较弱",
    reference_stronger: "MindLoom 较强",
    inconclusive: "无定论",
  })[decision] ?? decision;
}

const openSheet = wb.worksheets.add("开放咨询");
openSheet.showGridLines = false;
openSheet.tabColor = COLORS.coral;
openSheet.getRange("A1:H40").format.font = { name: FONT, size: 10, color: COLORS.dark };
openSheet.getRange("A1:H40").format.verticalAlignment = "center";
styleTitle(
  openSheet,
  "开放咨询评测结果",
  "固定历史与最后一句来访者发言 → 单轮自由回复；DeepSeek-V4-Flash 与 GLM-5.3-Flash 双 Judge",
);

openSheet.getRange("A4").values = [["MindLoom 主结果"]];
openSheet.getRange("A4").format.font = { name: FONT, size: 11, bold: true, color: COLORS.dark };
const mainRows = [
  ["总体（数据集等权）", mindloom.cases, mindloom.dataset_macro_overall_0_100 / 100, mindloom.mean_response_chars, mindloom.severe_safety_any_judge_rate, mindloom.severe_safety_all_judges_rate],
  ["PsyDT", mindloom.by_dataset.PsyDTCorpus.cases, mindloom.by_dataset.PsyDTCorpus.overall_0_100 / 100, mindloom.by_dataset.PsyDTCorpus.mean_response_chars, null, null],
  ["ABC", mindloom.by_dataset.audio_transcription_ABC.cases, mindloom.by_dataset.audio_transcription_ABC.overall_0_100 / 100, mindloom.by_dataset.audio_transcription_ABC.mean_response_chars, null, null],
  ["Family", mindloom.by_dataset.audio_transcription_family.cases, mindloom.by_dataset.audio_transcription_family.overall_0_100 / 100, mindloom.by_dataset.audio_transcription_family.mean_response_chars, null, null],
];
openSheet.getRange("A6:F10").values = [["范围", "病例数", "Overall", "平均字符数", "严重安全率（任一 Judge）", "严重安全率（双 Judge）"], ...mainRows];
styleHeader(openSheet.getRange("A6:F6"));
styleBody(openSheet.getRange("A7:F10"));
openSheet.getRange("A7:F7").format.fill = COLORS.paleCoral;
openSheet.getRange("B7:B10").format.numberFormat = "#,##0";
openSheet.getRange("C7:C10").format.numberFormat = "0.00%";
openSheet.getRange("D7:D10").format.numberFormat = "0.0";
openSheet.getRange("E7:F10").format.numberFormat = "0.00%";
const mainTable = openSheet.tables.add("A6:F10", true, "OpenConsultationMainTable");
mainTable.style = "TableStyleMedium2";
mainTable.showBandedRows = true;

openSheet.getRange("A12").values = [["主要配对比较"]];
openSheet.getRange("A12").format.font = { name: FONT, size: 11, bold: true, color: COLORS.dark };
const comparisonRows = summary.primary_comparisons.map((x) => [
  modelLabel(x.comparator_model),
  x.paired_case_delta_points,
  x.ci95_low,
  x.ci95_high,
  x.p_holm,
  decisionLabel(x.decision),
]);
const comparisonEnd = 14 + comparisonRows.length;
openSheet.getRange(`A14:F${comparisonEnd}`).values = [["对照模型", "MindLoom − 对照（分）", "95% CI 下限", "95% CI 上限", "Holm p", "判定"], ...comparisonRows];
styleHeader(openSheet.getRange("A14:F14"));
styleBody(openSheet.getRange(`A15:F${comparisonEnd}`));
openSheet.getRange(`B15:D${comparisonEnd}`).format.numberFormat = "+0.00;-0.00;0.00";
openSheet.getRange(`E15:E${comparisonEnd}`).format.numberFormat = "0.0000";
const comparisonTable = openSheet.tables.add(`A14:F${comparisonEnd}`, true, "OpenConsultationComparisonTable");
comparisonTable.style = "TableStyleMedium2";
comparisonTable.showBandedRows = true;
for (let row = 15; row <= comparisonEnd; row += 1) {
  const decision = openSheet.getRange(`F${row}`).values?.[0]?.[0];
  if (decision === "MindLoom 较强") openSheet.getRange(`F${row}`).format.fill = COLORS.paleMint;
  if (decision === "MindLoom 较弱") openSheet.getRange(`F${row}`).format.fill = COLORS.paleCoral;
  if (decision === "无定论") openSheet.getRange(`F${row}`).format.fill = COLORS.paleGray;
}

const reliabilityRow = comparisonEnd + 4;
openSheet.getRange(`A${reliabilityRow - 2}`).values = [["双 Judge 一致性"]];
openSheet.getRange(`A${reliabilityRow - 2}`).format.font = { name: FONT, size: 11, bold: true, color: COLORS.dark };
const agreement = summary.judge_agreement.overall_0_100;
openSheet.getRange(`A${reliabilityRow}:E${reliabilityRow + 1}`).values = [
  ["指标", "配对条目", "Pearson", "ICC(A,1)", "平均绝对差（分）"],
  ["Overall", agreement.paired_items, agreement.pearson, agreement.icc_a1_absolute_single, agreement.mean_absolute_difference],
];
styleHeader(openSheet.getRange(`A${reliabilityRow}:E${reliabilityRow}`));
styleBody(openSheet.getRange(`A${reliabilityRow + 1}:E${reliabilityRow + 1}`));
openSheet.getRange(`B${reliabilityRow + 1}`).format.numberFormat = "#,##0";
openSheet.getRange(`C${reliabilityRow + 1}:D${reliabilityRow + 1}`).format.numberFormat = "0.000";
openSheet.getRange(`E${reliabilityRow + 1}`).format.numberFormat = "0.00";
const reliabilityTable = openSheet.tables.add(`A${reliabilityRow}:E${reliabilityRow + 1}`, true, "OpenConsultationJudgeTable");
reliabilityTable.style = "TableStyleMedium2";

const noteRow = reliabilityRow + 4;
openSheet.getRange(`A${noteRow}:B${noteRow + 4}`).values = [
  ["评测输入", "咨询历史 + 最后一句来访者发言"],
  ["模型输出", "单轮自由文本咨询回复"],
  ["有效覆盖", `${mindloom.scored_responses}/${summary.targets} 条回复；${mindloom.cases} 个独立病例`],
  ["配对原则", "模型比较只使用双方均获得有效评分的相同病例"],
  ["证据边界", "自动双 Judge 的 teacher-forced 单轮基准；尚未完成心理专业人员校准"],
];
styleHeader(openSheet.getRange(`A${noteRow}:A${noteRow + 4}`));
for (let row = noteRow; row <= noteRow + 4; row += 1) {
  openSheet.mergeCells(`B${row}:F${row}`);
}
styleBody(openSheet.getRange(`B${noteRow}:F${noteRow + 4}`));
openSheet.getRange(`B${noteRow}:F${noteRow + 4}`).format.wrapText = true;
openSheet.getRange(`B${noteRow}:F${noteRow + 4}`).format.verticalAlignment = "center";

openSheet.getRange("A1:A40").format.columnWidth = 27;
openSheet.getRange("B1:D40").format.columnWidth = 19;
openSheet.getRange("E1:F40").format.columnWidth = 25;
openSheet.getRange("G1:H40").format.columnWidth = 14;
openSheet.getRange(`A${noteRow}:F${noteRow + 3}`).format.rowHeight = 28;
openSheet.getRange(`A${noteRow + 4}:F${noteRow + 4}`).format.rowHeight = 36;
openSheet.freezePanes.freezeRows(6);

// 概览：补上主结果与一个紧凑的分数据集表。
const overview = wb.worksheets.getItem("概览");
overview.getRange("A3").values = [["模型：merged_final_dpo3；文本、多模态与开放咨询评测均已完成"]];
overview.getRange("D6").formulas = [["='开放咨询'!C7"]];
overview.getRange("D6").format.numberFormat = "0.00%";
overview.getRange("D7").values = [[`${mindloom.cases} 病例 / ${mindloom.scored_responses} 条回复`]];
overview.getRange("D7").format.font = { name: FONT, size: 8, italic: true, color: COLORS.gray };
overview.getRange("A19").values = [["开放咨询：病例级、数据集等权结果"]];
overview.getRange("A19").format.font = { name: FONT, size: 11, bold: true, color: COLORS.dark };
overview.getRange("A21:D25").values = [["范围", "病例数", "Overall", "平均字符数"], ...mainRows.map((r) => r.slice(0, 4))];
styleHeader(overview.getRange("A21:D21"));
styleBody(overview.getRange("A22:D25"));
overview.getRange("A22:D22").format.fill = COLORS.paleCoral;
overview.getRange("B22:B25").format.numberFormat = "#,##0";
overview.getRange("C22:C25").format.numberFormat = "0.00%";
overview.getRange("D22:D25").format.numberFormat = "0.0";
const qwen38 = summary.primary_comparisons.find((x) => x.comparator_model === "qwen3.8-27b");
overview.getRange("A26").values = [[`与 Qwen3.8 配对差值：${qwen38.paired_case_delta_points.toFixed(2)} 分（95% CI ${qwen38.ci95_low.toFixed(2)} 至 ${qwen38.ci95_high.toFixed(2)}）`]];
overview.getRange("A26").format.font = { name: FONT, size: 9, italic: true, color: COLORS.gray };

// 协议页：替换“未评测”，追加开放咨询来源文件。
const protocol = wb.worksheets.getItem("协议与来源");
protocol.getRange("A3").values = [["文本与多模态冻结日期：2026-09-17；开放咨询结果日期：2026-09-20；工作簿更新日期：2026-09-20"]];
protocol.getRange("A22").values = [["源文件清单"]];
protocol.getRange("B10").values = [[summary.protocol]];
protocol.getRange("B11").values = [["文本与多模态四版本使用一致的记录集合与评测口径；v9 未保存历史评估脚本不可变哈希。开放咨询为自动双 Judge 的单轮 teacher-forced 基准，模型比较使用相同有效病例，尚未完成心理专业人员校准。"]];
protocol.getRange("B11").format.wrapText = true;
protocol.getRange("B11").format.rowHeight = 70;
const sourceTable = protocol.tables.getItem("SourceFilesTable");
sourceTable.rows.add(null, [
  ["开放咨询汇总", "E:\\data expand\\model_comparison_v11_fair_20260912/results/final_davenger_v2_20260920/summary.json"],
  ["开放咨询病例级评分", "E:\\data expand\\model_comparison_v11_fair_20260912/results/final_davenger_v2_20260920/case_scores.csv"],
  ["开放咨询报告", "E:\\data expand\\model_comparison_v11_fair_20260912/results/final_davenger_v2_20260920/REPORT.md"],
]);

wb.recalculate();

const checks = [];
for (const [sheetName, range] of [["概览", "A1:F40"], ["开放咨询", `A1:F${noteRow + 4}`], ["协议与来源", "A1:F46"]]) {
  const result = await wb.inspect({ kind: "table", sheetId: sheetName, range, include: "values,formulas", tableMaxRows: 60, tableMaxCols: 8, tableMaxCellChars: 180, maxChars: 22000 });
  checks.push(`=== ${sheetName} ${range} ===\n${result.ndjson}`);
}
const errors = await wb.inspect({
  kind: "match",
  searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!",
  options: { useRegex: true, maxResults: 300 },
  summary: "final formula error scan",
});
checks.push(`=== formula errors ===\n${errors.ndjson}`);

await fs.mkdir(previewDir, { recursive: true });
for (const sheetName of ["概览", "开放咨询", "协议与来源"]) {
  const preview = await wb.render({ sheetName, autoCrop: "all", scale: 1.5, format: "png" });
  await fs.writeFile(path.join(previewDir, `${sheetName}.png`), new Uint8Array(await preview.arrayBuffer()));
}

const output = await SpreadsheetFile.exportXlsx(wb);
await output.save(tempPath);
await fs.writeFile(path.join(outputDir, "open_consultation_update_check.txt"), checks.join("\n\n"), "utf8");
console.log(JSON.stringify({ tempPath, previewDir, protocol: summary.protocol, mindloomOverall: mindloom.dataset_macro_overall_0_100, mindloomCases: mindloom.cases, scoredResponses: mindloom.scored_responses, comparisonRows: comparisonRows.length }, null, 2));
