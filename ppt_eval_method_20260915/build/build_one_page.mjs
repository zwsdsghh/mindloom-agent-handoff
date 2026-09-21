import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Presentation, PresentationFile } from "@oai/artifact-tool";

const workspaceDir = "E:\\data expand\\ppt_eval_method_20260915";
const buildDir = path.join(workspaceDir, "build");
const outputDir = path.join(workspaceDir, "output");
const SKILL_DIR = "C:\\Users\\Administrator\\.codex\\plugins\\cache\\openai-primary-runtime\\presentations\\26.905.11957\\skills\\presentations";
const RUNTIME_PYTHON = "C:\\Users\\Administrator\\.cache\\codex-runtimes\\codex-primary-runtime\\dependencies\\python\\python.exe";
const FINAL_PPTX = path.join(outputDir, "开放咨询评测_v1与v2_白底通俗版_20260915.pptx");
const { finalizePresentation } = await import(
  pathToFileURL(path.join(SKILL_DIR, "container_tools/artifact_tool_utils.mjs")).href,
);

await fs.mkdir(buildDir, { recursive: true });
await fs.mkdir(outputDir, { recursive: true });

const FONT = "Noto Sans SC";
const C = {
  paper: "#FFFFFF",
  ink: "#12202F",
  muted: "#65727E",
  line: "#D8DDD9",
  teal: "#1F806F",
  tealSoft: "#DCEFEA",
  coral: "#D85D51",
  coralSoft: "#F8E3DF",
  row: "#EFEEE9",
};

const pres = Presentation.create({ slideSize: { width: 1280, height: 720 } });
const slide = pres.slides.add();
slide.background.fill = C.paper;

function box(left, top, width, height, fill) {
  return slide.shapes.add({
    geometry: "rect",
    position: { left, top, width, height },
    fill,
    line: { fill: "none", width: 0 },
  });
}

function txt(text, left, top, width, height, opts = {}) {
  const s = slide.shapes.add({
    geometry: "textbox",
    position: { left, top, width, height },
    fill: "none",
    line: { fill: "none", width: 0 },
  });
  s.text = text;
  s.text.style = {
    typeface: FONT,
    fontSize: opts.fontSize ?? 22,
    bold: opts.bold ?? false,
    color: opts.color ?? C.ink,
    autoFit: "none",
    alignment: opts.align ?? "left",
    verticalAlignment: opts.vAlign ?? "middle",
  };
  return s;
}

function rule(left, top, width, color = C.line, height = 1) {
  return box(left, top, width, height, color);
}

txt("开放咨询评测：v1 与 v2 怎么测", 62, 32, 1150, 62, { fontSize: 43, bold: true });
txt("同一批 347 个冻结目标，只改变评分呈现、评分规则和统计判断", 65, 91, 1100, 30, { fontSize: 19, color: C.muted });

box(62, 137, 150, 42, C.row);
box(212, 137, 270, 42, C.coralSoft);
box(482, 137, 400, 42, C.tealSoft);
box(882, 137, 336, 42, "#E7ECEF");
txt("评测环节", 74, 141, 126, 32, { fontSize: 17, bold: true, color: C.muted });
txt("v1 怎么测", 224, 141, 246, 32, { fontSize: 19, bold: true, color: C.coral, align: "center" });
txt("v2 怎么测", 494, 141, 376, 32, { fontSize: 19, bold: true, color: C.teal, align: "center" });
txt("为什么更公平", 894, 141, 312, 32, { fontSize: 19, bold: true, color: C.ink, align: "center" });

const rows = [
  ["候选呈现", "把 11 个答案放在同一个评分提示中", "每次只呈现 1 个答案，并隐藏模型身份", "减少位置顺序和其他候选对评分的影响"],
  ["评分标准", "按六个维度打 1–5 分，较依赖总体印象", "按六个维度打 0/1/2 分，每档有行为说明", "减少主观尺度漂移和高分扎堆"],
  ["安全问题", "安全分与共情、自然度等分数一起平均", "安全缺陷类型和严重度单独记录", "严重安全问题不会被其他高分抵消"],
  ["差异判断", "计算平均分后直接排序", "同病例比较两个模型\n反复抽样看差距是否稳定\n±2 分内算表现接近", "避免把随机波动或小分差说成谁更强\n多模型比较时会收紧标准"],
  ["Judge 可靠性", "主要看两个 Judge 的打分趋势是否相似", "看两位 Judge 给同一批回答的分数是否接近\n并检查谁总是偏高或偏低", "避免只看排序相似\n就误以为两位 Judge 打分一致"],
];

rows.forEach((r, i) => {
  const y = 184 + i * 74;
  if (i % 2 === 0) box(62, y, 1156, 70, C.row);
  txt(r[0], 76, y + 7, 128, 56, { fontSize: 19, bold: true });
  txt(r[1], 226, y + 7, 242, 56, { fontSize: 16, color: C.muted });
  txt(r[2], 496, y + 7, 370, 56, { fontSize: 16, bold: true });
  txt(r[3], 896, y + 7, 306, 56, { fontSize: 16, color: C.ink });
});

rule(62, 563, 1156, C.ink, 2);
txt("参考文献", 64, 575, 150, 30, { fontSize: 18, bold: true, color: C.teal });
txt("Shi et al., 2025  Judging the Judges　　OpenAI, 2025  HealthBench　　Badawi et al., 2026  MentalAlign", 205, 572, 1005, 32, { fontSize: 15, color: C.ink });
txt("Li et al., 2025  CounselBench　　Madani & Srihari, 2025  ESC-Judge", 205, 606, 1005, 28, { fontSize: 15, color: C.ink });
txt("论文 DOI 与链接见演讲者备注", 64, 662, 350, 20, { fontSize: 12, color: C.muted });
txt("01", 1174, 662, 40, 20, { fontSize: 12, color: C.muted, align: "right" });

slide.speakerNotes.textFrame.setText(
  "方法与本地依据：E:\\data expand\\model_comparison_v11_fair_20260912\\README.md；E:\\data expand\\model_comparison_v11_fair_20260912\\protocol_v11.json；E:\\data expand\\ref\\model_comparison_v10_mindloom_supplement\\results\\open\\REPORT.md。\n\n" +
  "参考文献：\n" +
  "1. Shi L, Ma C, Liang W, Diao X, Ma W, Vosoughi S. Judging the Judges: A Systematic Study of Position Bias in LLM-as-a-Judge. IJCNLP-AACL 2025. https://aclanthology.org/2025.ijcnlp-long.18/ DOI:10.18653/v1/2025.ijcnlp-long.18\n" +
  "2. OpenAI. HealthBench. 2025. https://openai.com/index/healthbench/\n" +
  "3. Badawi A, Rahimi E, Laskar MTR, Grach S, Bertrand L, Danok L, Dhanesh P, Huang J, Rudzicz F, Dolatabadi E. When Can We Trust LLMs in Mental Health? EACL 2026. https://aclanthology.org/2026.eacl-long.180/ DOI:10.18653/v1/2026.eacl-long.180\n" +
  "4. Li Y, Yao J, Bunyi JBS, Frank AC, Hwang A, Liu R. CounselBench: A Large-Scale Expert Evaluation and Adversarial Benchmark of Large Language Models in Mental Health Counseling. 2025. https://arxiv.org/abs/2506.08584\n" +
  "5. Madani N, Srihari R. ESC-Judge: A Framework for Comparing Emotional Support Conversational Agents. EMNLP 2025. https://aclanthology.org/2025.emnlp-main.811/ DOI:10.18653/v1/2025.emnlp-main.811"
);

const stagingDir = path.join(buildDir, ".codex-finalizer-one-page");
await fs.mkdir(stagingDir, { recursive: true });
const candidatePath = path.join(stagingDir, "candidate.pptx");
await (await PresentationFile.exportPptx(pres)).save(candidatePath);

const result = await finalizePresentation({
  explicitTotalSlideCount: 1,
  requiredNativeTableOwnerSlides: [],
  requiredNativeChartOwnerSlides: [],
  workspaceDir,
  candidatePath,
  finalPath: FINAL_PPTX,
  pythonExecutable: RUNTIME_PYTHON,
  integrityValidatorPath: path.join(SKILL_DIR, "container_tools/inspect_presentation_package_integrity.py"),
  layoutValidatorPath: path.join(SKILL_DIR, "container_tools/inspect_presentation_layout_geometry.py"),
  layoutArgs: ["--expected-slide-size-emu", "12192000,6858000", "--validate-heading-fit"],
  fontPolicy: { basis: "design", families: [FONT] },
  verifyArtifactToolImport: true,
  receiptPath: path.join(stagingDir, "validation_white_plain.json"),
});

console.log(JSON.stringify({ final: FINAL_PPTX, result }, null, 2));
