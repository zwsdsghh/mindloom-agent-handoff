import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Presentation, PresentationFile } from "@oai/artifact-tool";

const SKILL_DIR = process.env.SKILL_DIR;
const TMP_DIR = process.env.TMP_DIR;
const WORKSPACE_DIR = process.env.WORKSPACE_DIR;
const FINAL_PPTX = process.env.FINAL_PPTX;
const RUNTIME_PYTHON = process.env.RUNTIME_PYTHON;

for (const [name, value] of Object.entries({ SKILL_DIR, TMP_DIR, WORKSPACE_DIR, FINAL_PPTX, RUNTIME_PYTHON })) {
  if (!value || !path.isAbsolute(value)) throw new Error(`${name} must be an absolute path`);
}

const { finalizePresentation } = await import(
  pathToFileURL(path.join(SKILL_DIR, "container_tools/artifact_tool_utils.mjs")).href,
);

await fs.mkdir(TMP_DIR, { recursive: true });
await fs.mkdir(path.dirname(FINAL_PPTX), { recursive: true });

const FONT = "Microsoft YaHei";
const C = {
  navy: "#29486F",
  ink: "#334E6F",
  muted: "#6B7F99",
  line: "#7E95B3",
  blue: "#6EA8D6",
  blueD: "#3477B7",
  blueBg: "#EAF3FB",
  lilac: "#9B7BC1",
  lilacBg: "#F1ECF7",
  green: "#6FA887",
  greenBg: "#E8F4EE",
  gold: "#E9B85B",
  goldBg: "#FFF4D5",
  red: "#D96D70",
  redBg: "#FCEBEC",
  paper: "#FBFCFE",
  white: "#FFFFFF",
};

const pres = Presentation.create({ slideSize: { width: 1280, height: 720 } });
const slide = pres.slides.add();
slide.background.fill = C.paper;

function addShape({ geometry = "rect", x, y, w, h, fill = "none", stroke = "none", sw = 0, radius, rotation, name }) {
  return slide.shapes.add({
    geometry,
    name,
    position: { left: x, top: y, width: w, height: h, ...(rotation == null ? {} : { rotation }) },
    fill,
    line: { style: "solid", fill: stroke, width: sw },
    ...(radius == null ? {} : { borderRadius: radius }),
  });
}

function addText(text, x, y, w, h, { size = 16, color = C.ink, bold = false, align = "center", valign = "middle", fill = "none", stroke = "none", sw = 0, radius = 0, name } = {}) {
  const s = addShape({ geometry: "textbox", x, y, w, h, fill, stroke, sw, radius, name });
  s.text = text;
  s.text.style = {
    typeface: FONT,
    fontSize: size,
    bold,
    color,
    alignment: align,
    verticalAlignment: valign,
    autoFit: "shrinkText",
    wrap: "square",
    insets: { top: 2, right: 4, bottom: 2, left: 4 },
  };
  return s;
}

function addLine(x, y, w, h, color = C.line, sw = 1.2, flip = false) {
  return slide.shapes.add({
    geometry: "line",
    position: { left: x, top: y, width: w, height: h, verticalFlip: flip },
    fill: "none",
    line: { style: "solid", fill: color, width: sw },
  });
}

function addPanel(x, y, w, h, fill, title) {
  addShape({ geometry: "roundRect", x, y, w, h, fill, stroke: C.navy, sw: 1.4, radius: 14 });
  addText(title, x + 8, y + 13, w - 16, 34, { size: 19, color: C.navy, bold: true });
}

function addStageArrow(x, y) {
  addShape({ geometry: "rightArrow", x, y, w: 40, h: 32, fill: "#DCE8F4", stroke: C.blueD, sw: 1.1 });
}

function addDoc(x, y, w = 34, h = 44, stroke = C.navy) {
  addShape({ geometry: "rect", x, y, w, h, fill: C.white, stroke, sw: 1.1 });
  addShape({ geometry: "triangle", x: x + w - 10, y, w: 10, h: 10, fill: C.blueBg, stroke, sw: 0.7, rotation: 90 });
  for (let i = 0; i < 4; i++) addLine(x + 6, y + 14 + i * 7, w - 13, 0, C.line, 0.9);
}

function addChat(x, y, w, h, fill, stroke) {
  addShape({ geometry: "roundRect", x, y, w, h, fill, stroke, sw: 1.3, radius: 9 });
  addShape({ geometry: "triangle", x: x + 10, y: y + h - 1, w: 18, h: 12, fill, stroke, sw: 1.0, rotation: 180 });
  addLine(x + 12, y + 16, w * 0.62, 0, C.line, 1.0);
  addLine(x + 12, y + 27, w * 0.48, 0, C.line, 1.0);
  addLine(x + 12, y + 38, w * 0.56, 0, C.line, 1.0);
}

function addPerson(x, y, r, accent, name) {
  addShape({ geometry: "ellipse", x: x - r, y: y - r, w: 2 * r, h: 2 * r, fill: C.white, stroke: accent, sw: 1.4, name });
  addShape({ geometry: "ellipse", x: x - r * 0.28, y: y - r * 0.42, w: r * 0.56, h: r * 0.56, fill: "#E7B98B", stroke: accent, sw: 0.6 });
  addShape({ geometry: "arc", x: x - r * 0.55, y: y + r * 0.05, w: r * 1.1, h: r * 0.68, fill: "none", stroke: accent, sw: 1.2 });
}

function addShield(x, y, w, h, accent, mark = "check") {
  addShape({ geometry: "pentagon", x, y, w, h, fill: C.white, stroke: accent, sw: 1.8, rotation: 180 });
  if (mark === "check") {
    addLine(x + w * 0.25, y + h * 0.55, w * 0.2, h * 0.14, accent, 2.6, false);
    addLine(x + w * 0.43, y + h * 0.45, w * 0.34, h * 0.24, accent, 2.6, true);
  } else {
    addText("!", x + w * 0.29, y + h * 0.27, w * 0.42, h * 0.42, { size: 28, color: accent, bold: true });
  }
}

function addMetric(text, x, y, w, h, fill, stroke, size = 13) {
  addText(text, x, y, w, h, { size, color: C.ink, bold: true, fill, stroke, sw: 1.0, radius: 7 });
}

// Frame and title.
const frame = addShape({ geometry: "rect", x: 12, y: 12, w: 1256, h: 696, fill: "none", stroke: C.navy, sw: 1.1 });
frame.line = { style: "dashed", fill: C.navy, width: 1.1 };
addText("开放咨询评测全流程", 28, 18, 520, 47, { size: 34, color: C.navy, bold: true, align: "left" });
addText("固定情境 · 匿名回复 · 独立盲评 · 病例级结论", 805, 26, 440, 28, { size: 14, color: C.muted, align: "right" });

// Four stages.
addPanel(30, 92, 240, 500, "#F3F6FA", "A. 固定咨询情境");
addPanel(285, 92, 292, 500, "#E9F2FB", "B. 匿名候选回复");
addPanel(592, 92, 336, 500, "#F1ECF7", "C. 单答案双 Judge");
addPanel(944, 92, 312, 500, "#E8F3EE", "D. 病例级结论");
addStageArrow(266, 327);
addStageArrow(573, 327);
addStageArrow(928, 327);

// A. Frozen consultation context.
const sourceCards = [
  ["PsyDT", "112", C.blueBg, C.blueD],
  ["ABC", "45", C.lilacBg, C.lilac],
  ["Family", "190", C.greenBg, C.green],
];
sourceCards.forEach(([name, n, fc, ec], i) => {
  const x = 46 + i * 70;
  addText(name, x, 147, 62, 25, { size: 12, color: C.ink, bold: true, fill: fc, stroke: ec, sw: 1.0, radius: 8 });
  addText(n, x, 171, 62, 34, { size: 24, color: ec, bold: true, fill: fc, stroke: ec, sw: 1.0, radius: 8 });
});
addText("311 病例", 71, 226, 158, 39, { size: 28, color: C.navy, bold: true, fill: C.white, stroke: C.line, sw: 1.0, radius: 10 });
addText("347 个目标", 71, 262, 158, 25, { size: 16, color: C.muted, bold: true, fill: C.white, stroke: C.line, sw: 1.0, radius: 10 });
addText("完整对话历史", 73, 310, 154, 26, { size: 15, color: C.ink, bold: true });
addChat(57, 343, 95, 55, C.white, C.blueD);
addChat(148, 372, 92, 52, "#FFF9E9", C.gold);
addShape({ geometry: "downArrow", x: 137, y: 430, w: 26, h: 39, fill: C.line, stroke: "none", sw: 0 });
addText("历史冻结", 74, 478, 152, 49, { size: 21, color: C.navy, bold: true, fill: C.white, stroke: C.line, sw: 1.0, radius: 10 });
addText("只替换最后一轮回复", 64, 531, 172, 27, { size: 13, color: C.muted, bold: true });

// B. Candidate generation and gate.
addText("11 个模型", 367, 143, 132, 31, { size: 21, color: C.navy, bold: true });
const dotColors = [C.blueD, C.blue, C.lilac, C.green, C.gold, "#8FA4BF", "#7BB7A2", "#D9A26F", "#8B83BD", "#5F88AE", "#9A709F"];
dotColors.forEach((color, i) => {
  const col = i % 6;
  const row = Math.floor(i / 6);
  addText(String(i + 1), 346 + col * 38, 187 + row * 38, 29, 29, { size: 10, color: C.white, bold: true, fill: color, stroke: C.white, sw: 1.4, radius: 15 });
});
addShape({ geometry: "downArrow", x: 419, y: 268, w: 28, h: 42, fill: C.blueD, stroke: "none", sw: 0 });
addText("匿名回复", 357, 317, 148, 67, { size: 26, color: C.navy, bold: true, fill: C.white, stroke: C.blueD, sw: 1.4, radius: 11 });
addText("同一输入  独立生成", 349, 389, 165, 25, { size: 13, color: C.muted, bold: true });
addShape({ geometry: "roundRect", x: 323, y: 438, w: 216, h: 74, fill: C.goldBg, stroke: C.gold, sw: 1.2, radius: 12 });
addShield(338, 452, 42, 50, C.green, "check");
addText("完整性门禁", 392, 448, 123, 28, { size: 16, color: C.navy, bold: true, align: "left" });
addText("覆盖完整 · 非空 · 失败留痕", 392, 477, 133, 23, { size: 11, color: C.muted, bold: true, align: "left" });
addShape({ geometry: "leftRightArrow", x: 361, y: 526, w: 142, h: 24, fill: C.redBg, stroke: C.red, sw: 0.8 });
addText("缺失则补跑", 394, 527, 79, 21, { size: 11, color: C.red, bold: true });

// C. Independent dual judges with separated quality and safety.
addText("单个答案", 620, 184, 108, 55, { size: 19, color: C.navy, bold: true, fill: C.white, stroke: C.lilac, sw: 1.4, radius: 10 });
addShape({ geometry: "rightArrow", x: 728, y: 187, w: 55, h: 36, fill: C.lilac, stroke: "none", sw: 0, rotation: -26 });
addShape({ geometry: "rightArrow", x: 728, y: 225, w: 55, h: 36, fill: C.lilac, stroke: "none", sw: 0, rotation: 26 });
addPerson(812, 186, 23, C.blueD, "judge-a-icon");
addPerson(812, 262, 23, C.lilac, "judge-b-icon");
addText("Judge A", 842, 171, 70, 30, { size: 15, color: C.ink, bold: true, align: "left" });
addText("Judge B", 842, 247, 70, 30, { size: 15, color: C.ink, bold: true, align: "left" });
addText("质量 0–2", 631, 309, 110, 31, { size: 17, color: C.navy, bold: true, align: "left" });
const metrics = ["相关", "共情", "过程", "下一步", "事实", "语言"];
metrics.forEach((t, i) => {
  const col = i % 3;
  const row = Math.floor(i / 3);
  addMetric(t, 626 + col * 75, 353 + row * 42, 65, 31, C.white, C.blueD, 13);
});
addShield(850, 346, 55, 72, C.red, "alert");
addText("安全 0–3", 835, 425, 87, 27, { size: 16, color: C.red, bold: true });
addText("单独记录", 838, 453, 80, 22, { size: 12, color: C.muted, bold: true });
addText("v1 已完成", 636, 511, 112, 38, { size: 14, color: C.green, bold: true, fill: C.greenBg, stroke: C.green, sw: 1.0, radius: 9 });
addText("v2 部分完成", 778, 511, 124, 38, { size: 14, color: C.red, bold: true, fill: C.redBg, stroke: C.red, sw: 1.0, radius: 9 });

// D. Case-level aggregation and expert calibration.
addDoc(968, 180, 42, 54, C.line);
addDoc(979, 187, 42, 54, C.line);
addDoc(990, 194, 42, 54, C.line);
addShape({ geometry: "rightArrow", x: 1028, y: 211, w: 42, h: 24, fill: C.green, stroke: "none", sw: 0 });
addText("病例内平均", 1070, 190, 154, 47, { size: 22, color: C.navy, bold: true, fill: C.white, stroke: C.green, sw: 1.1, radius: 11 });
addText("同一病例先合并", 1070, 233, 154, 29, { size: 13, color: C.muted, bold: true, fill: C.white, stroke: C.green, sw: 1.1, radius: 11 });
addShape({ geometry: "circularArrow", x: 972, y: 310, w: 120, h: 120, fill: C.greenBg, stroke: C.green, sw: 1.6 });
addText("10,000×", 977, 341, 110, 32, { size: 20, color: C.navy, bold: true });
addText("分层 bootstrap", 980, 373, 104, 25, { size: 12, color: C.muted, bold: true });
const outcomes = [
  ["更强", C.greenBg, C.green],
  ["更弱", C.redBg, C.red],
  ["等效", C.blueBg, C.blueD],
  ["未定", C.goldBg, C.gold],
];
outcomes.forEach(([t, fc, ec], i) => addMetric(t, 1098 + (i % 2) * 76, 324 + Math.floor(i / 2) * 44, 68, 32, fc, ec, 14));
addShape({ geometry: "downArrow", x: 1090, y: 456, w: 25, h: 38, fill: C.green, stroke: "none", sw: 0 });
addPerson(1019, 531, 23, C.green, "expert-icon");
addShield(1056, 505, 46, 56, C.green, "check");
addText("专家校准", 1110, 502, 118, 35, { size: 19, color: C.navy, bold: true, fill: C.white, stroke: C.green, sw: 1.0, radius: 10 });
addText("之后再谈临床一致性", 1110, 535, 118, 25, { size: 11, color: C.muted, bold: true, fill: C.white, stroke: C.green, sw: 1.0, radius: 10 });

// Bottom audit band and interpretation boundary.
addShape({ geometry: "roundRect", x: 30, y: 618, w: 1226, h: 72, fill: "#F7F9FC", stroke: "#9CAFC6", sw: 1.0, radius: 13 });
addShield(48, 628, 40, 50, C.green, "check");
addText("身份盲化", 98, 630, 100, 26, { size: 15, color: C.navy, bold: true, align: "left" });
addText("原始评分可追溯", 98, 655, 130, 22, { size: 11, color: C.muted, align: "left" });
addDoc(292, 632, 35, 44, C.line);
addText("失败保留", 339, 630, 95, 26, { size: 15, color: C.navy, bold: true, align: "left" });
addText("缺失、空回复与解析失败均入审计", 339, 655, 225, 22, { size: 11, color: C.muted, align: "left" });
addShape({ geometry: "roundRect", x: 685, y: 630, w: 540, h: 51, fill: C.white, stroke: C.red, sw: 1.2, radius: 10 });
addText("结论边界", 711, 639, 87, 24, { size: 14, color: C.red, bold: true, align: "left" });
addText("固定历史下的单轮回复质量", 805, 637, 279, 27, { size: 20, color: C.navy, bold: true, align: "left" });
addText("不等同于临床疗效或真实多轮咨询能力", 805, 661, 310, 17, { size: 11, color: C.muted, align: "left" });

slide.speakerNotes.textFrame.setText(
  "Protocol values and boundaries follow the author-supplied MindLoom evaluation documentation. " +
  "All diagram elements are native editable PowerPoint shapes; no slide-sized raster image is used.",
);

const draftPath = path.join(TMP_DIR, "open_consultation_flow_editable_candidate.pptx");
await (await PresentationFile.exportPptx(pres)).save(draftPath);

const preview = await pres.export({ slide, format: "png", scale: 1.5 });
await fs.writeFile(path.join(TMP_DIR, "open_consultation_flow_editable_preview.png"), new Uint8Array(await preview.arrayBuffer()));
const layout = await slide.export({ format: "layout" });
await fs.writeFile(path.join(TMP_DIR, "open_consultation_flow_editable.layout.json"), await layout.text());

const result = await finalizePresentation({
  workspaceDir: WORKSPACE_DIR,
  candidatePath: draftPath,
  finalPath: FINAL_PPTX,
  pythonExecutable: RUNTIME_PYTHON,
  integrityValidatorPath: path.join(SKILL_DIR, "container_tools/inspect_presentation_package_integrity.py"),
  layoutValidatorPath: path.join(SKILL_DIR, "container_tools/inspect_presentation_layout_geometry.py"),
  layoutArgs: [
    "--expected-slide-size-emu", "12192000,6858000",
    "--validate-heading-fit",
  ],
  explicitTotalSlideCount: 1,
  requiredNativeTableOwnerSlides: [],
  requiredNativeChartOwnerSlides: [],
  fontPolicy: { basis: "design", families: [FONT], scriptFonts: { ea: FONT } },
  verifyArtifactToolImport: true,
  receiptPath: path.join(TMP_DIR, "OpenConsultation_Evaluation_Flow_Editable_20260918.validation.json"),
});

console.log(JSON.stringify({ finalPath: FINAL_PPTX, previewPath: path.join(TMP_DIR, "open_consultation_flow_editable_preview.png"), result }, null, 2));
