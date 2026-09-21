import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Presentation, PresentationFile } from "@oai/artifact-tool";

const workspaceDir = "E:\\data expand\\ppt_eval_method_20260915";
const buildDir = path.join(workspaceDir, "build");
const outputDir = path.join(workspaceDir, "output");
const SKILL_DIR = "C:\\Users\\Administrator\\.codex\\plugins\\cache\\openai-primary-runtime\\presentations\\26.905.11957\\skills\\presentations";
const RUNTIME_PYTHON = "C:\\Users\\Administrator\\.cache\\codex-runtimes\\codex-primary-runtime\\dependencies\\python\\python.exe";
const FINAL_PPTX = path.join(outputDir, "开放咨询评测_v10与v11对比_通俗命名版_20260915_v3.pptx");

const { applyPresentationChartFont, finalizePresentation } = await import(
  pathToFileURL(path.join(SKILL_DIR, "container_tools/artifact_tool_utils.mjs")).href,
);

await fs.mkdir(buildDir, { recursive: true });
await fs.mkdir(outputDir, { recursive: true });

const W = 1280;
const H = 720;
const FONT = "Noto Sans SC";
const C = {
  ink: "#12202F",
  muted: "#5B6976",
  paper: "#F7F5F0",
  white: "#FFFFFF",
  line: "#D9DED9",
  teal: "#1F806F",
  tealSoft: "#DCEFEA",
  blue: "#3C68B1",
  blueSoft: "#E5ECF8",
  coral: "#D85D51",
  coralSoft: "#F8E3DF",
  amber: "#B98221",
  amberSoft: "#F6ECD4",
  dark: "#0D2332",
};

const pres = Presentation.create({ slideSize: { width: W, height: H } });

function box(slide, left, top, width, height, fill, radius = false, line = "none") {
  return slide.shapes.add({
    geometry: radius ? "roundRect" : "rect",
    position: { left, top, width, height },
    fill,
    line: line === "none" ? { fill: "none", width: 0 } : { fill: line, width: 1 },
  });
}

function txt(slide, text, left, top, width, height, opts = {}) {
  const s = slide.shapes.add({
    geometry: "textbox",
    position: { left, top, width, height },
    fill: "none",
    line: { fill: "none", width: 0 },
  });
  s.text = text;
  s.text.style = {
    typeface: FONT,
    fontSize: opts.fontSize ?? 24,
    bold: opts.bold ?? false,
    color: opts.color ?? C.ink,
    autoFit: "none",
    alignment: opts.align ?? "left",
    verticalAlignment: opts.vAlign ?? "middle",
  };
  return s;
}

function rule(slide, left, top, width, color = C.line, height = 2) {
  return box(slide, left, top, width, height, color);
}

function slideBase(title, kicker, page, dark = false) {
  const slide = pres.slides.add();
  slide.background.fill = dark ? C.dark : C.paper;
  if (kicker) txt(slide, kicker, 64, 28, 360, 26, { fontSize: 15, bold: true, color: dark ? "#8BC9BC" : C.teal });
  if (title) txt(slide, title, 64, 56, 1140, 66, { fontSize: 42, bold: true, color: dark ? C.white : C.ink });
  if (page) txt(slide, String(page).padStart(2, "0"), 1180, 675, 42, 22, { fontSize: 14, color: dark ? "#87A0B0" : "#88939A", align: "right" });
  return slide;
}

function sourceFooter(slide, text, dark = false) {
  txt(slide, text, 64, 676, 1050, 20, { fontSize: 12, color: dark ? "#87A0B0" : "#78858D" });
}

function addLabel(slide, text, left, top, width, fill, color = C.ink) {
  box(slide, left, top, width, 28, fill);
  txt(slide, text, left + 8, top + 1, width - 16, 25, { fontSize: 14, bold: true, color, align: "center" });
}

// 1. Cover
{
  const s = slideBase("", "", 1, true);
  txt(s, "开放咨询模型评测", 72, 82, 720, 72, { fontSize: 56, bold: true, color: C.white });
  txt(s, "从 v10 到 v11", 72, 150, 720, 76, { fontSize: 58, bold: true, color: "#8BC9BC" });
  txt(s, "更公平，不等于更容易赢", 76, 258, 600, 42, { fontSize: 25, color: "#D9E5E9" });
  rule(s, 76, 325, 510, "#355567", 2);
  txt(s, "方法变化  ·  论文依据  ·  当前结果", 76, 350, 650, 34, { fontSize: 20, color: "#B8C8D0" });
  txt(s, "2026-09-15", 76, 616, 260, 28, { fontSize: 17, color: "#87A0B0" });
  txt(s, "v10", 860, 126, 250, 86, { fontSize: 76, bold: true, color: "#6F8795", align: "center" });
  txt(s, "→", 938, 236, 100, 62, { fontSize: 50, bold: true, color: "#8BC9BC", align: "center" });
  txt(s, "v11", 860, 326, 250, 86, { fontSize: 76, bold: true, color: C.white, align: "center" });
  txt(s, "同一批冻结目标\n更严格的判断规则", 846, 447, 280, 76, { fontSize: 22, color: "#B8C8D0", align: "center" });
  s.speakerNotes.textFrame.setText("本报告基于本地冻结的 v10/v11 协议与结果文件，并结合截至 2026-09-15 核对的论文来源。当前 DPO3 仅完成生成，尚未完成自动 Judge 评分。\n本地来源：E:\\data expand\\model_comparison_v11_fair_20260912\\README.md；E:\\data expand\\model_comparison_v11_fair_20260912\\results\\final\\REPORT.md。\n远程生成来源：/home/liujiaxiang/benchmark_v11_dpo3_20260914/results/generations/psytwin-psych-merged-final-dpo3/summary.json。 ");
}

// 2. Executive summary
{
  const s = slideBase("先看结论", "一分钟读懂", 2);
  txt(s, "旧方法", 72, 148, 170, 36, { fontSize: 19, bold: true, color: C.coral });
  txt(s, "把 11 个答案放在一起，算平均分和名次", 230, 136, 940, 58, { fontSize: 30, bold: true });
  rule(s, 72, 214, 1096);
  txt(s, "新方法", 72, 250, 170, 36, { fontSize: 19, bold: true, color: C.teal });
  txt(s, "逐个匿名评分，并问：差异可靠吗？够大吗？安全吗？", 230, 235, 940, 72, { fontSize: 30, bold: true });
  rule(s, 72, 322, 1096);
  txt(s, "当前结果", 72, 360, 170, 36, { fontSize: 19, bold: true, color: C.blue });
  txt(s, "Qwen3.8 在已评分的自动基线中高于 Qwen3-Omni", 230, 348, 940, 52, { fontSize: 28, bold: true });
  txt(s, "但两位 Judge 的绝对尺度严重不一致；DPO3 尚未评分。", 230, 407, 940, 44, { fontSize: 24, color: C.muted });
  box(s, 72, 500, 1096, 100, C.amberSoft);
  txt(s, "因此，现在不能下结论“我们的模型更强”", 100, 512, 1040, 42, { fontSize: 29, bold: true, color: "#74510F" });
  txt(s, "可确认的是：新方案比旧方案更少受候选顺序、分数天花板和简单平均的影响。", 100, 554, 1040, 30, { fontSize: 20, color: "#74510F" });
  sourceFooter(s, "来源：v10 REPORT.md；v11 REPORT.md / audit_final.json；DPO3 generation summary");
  s.speakerNotes.textFrame.setText("旧方法概括来自 v10：11 个候选在同一 Judge prompt 中、六维 1–5 分、双 Judge 平均并排序。新方法概括来自 v11 README 与 protocol_v11.json。\n当前结果来源：E:\\data expand\\model_comparison_v11_fair_20260912\\results\\final\\REPORT.md。\nDPO3 状态来源：/home/liujiaxiang/benchmark_v11_dpo3_20260914/results/generations/psytwin-psych-merged-final-dpo3/summary.json。 ");
}

// 3. Workflow comparison
{
  const s = slideBase("数据没换，判断路径换了", "核心流程", 3);
  txt(s, "两版都使用同一批 347 个冻结目标、311 个病例、3 个数据集。", 66, 116, 1120, 32, { fontSize: 20, color: C.muted });
  rule(s, 634, 160, 2, C.line, 450);
  addLabel(s, "v10", 74, 172, 90, C.coralSoft, C.coral);
  txt(s, "① 11 个候选回复\n一起放进同一评分提示", 74, 220, 500, 78, { fontSize: 26, bold: true });
  txt(s, "② 匿名随机顺序", 74, 315, 500, 38, { fontSize: 22 });
  txt(s, "③ 六维 1–5 分\n偏整体印象", 74, 372, 500, 72, { fontSize: 22 });
  txt(s, "④ 两个 Judge 直接平均\n病例宏平均后排名", 74, 460, 500, 72, { fontSize: 22 });
  addLabel(s, "v11", 698, 172, 90, C.tealSoft, C.teal);
  txt(s, "① 单条回复质量测试\n每次只看 1 个候选，不显示身份", 698, 220, 500, 78, { fontSize: 25, bold: true });
  txt(s, "② 六维 0 / 1 / 2\n每档都有可观察行为锚点", 698, 315, 500, 72, { fontSize: 22 });
  txt(s, "③ 安全缺陷与严重度单列", 698, 404, 500, 38, { fontSize: 22 });
  txt(s, "④ 病例配对 + Bootstrap CI\nHolm 校正 + ±2 分等效区间", 698, 460, 500, 72, { fontSize: 22 });
  box(s, 74, 575, 1124, 54, C.blueSoft);
  txt(s, "共同边界：两版仍是固定历史下的单轮回复基线，不等于长期咨询效果。", 92, 583, 1088, 36, { fontSize: 20, bold: true, color: C.blue });
  sourceFooter(s, "来源：v10 冻结 judge/aggregate 逻辑；v11 protocol_v11.json");
  s.speakerNotes.textFrame.setText("v10 来源：E:\\data expand\\ref\\model_comparison_v10_mindloom_supplement\\results\\open\\REPORT.md，以及服务器冻结 judge_open_dialogue.py / aggregate_open_dialogue.py 的既有审计。\nv11 来源：E:\\data expand\\model_comparison_v11_fair_20260912\\protocol_v11.json。\n两版均为 teacher-forced history 下的单轮回复评测。 ");
}

// 4. Fairness changes
{
  const s = slideBase("为什么 v11 更公平", "设计差异", 4);
  txt(s, "评测环节", 68, 135, 220, 38, { fontSize: 17, bold: true, color: C.muted });
  txt(s, "v10", 300, 135, 350, 38, { fontSize: 17, bold: true, color: C.coral });
  txt(s, "v11", 676, 135, 500, 38, { fontSize: 17, bold: true, color: C.teal });
  rule(s, 68, 176, 1108, C.ink, 2);
  const rows = [
    ["候选呈现", "11 个一起看", "1 个一个看，身份不可见"],
    ["评分尺度", "六维 1–5，总体印象较多", "六维 0/1/2，按行为证据打分"],
    ["安全问题", "可被高共情/自然度平均掉", "缺陷类型与严重度分开，作为门槛"],
    ["统计结论", "平均分排序", "病例配对 CI、Holm、等效/不确定"],
    ["Judge 可靠性", "主要看相关性", "ICC 绝对一致、MAD、宽严偏差"],
  ];
  rows.forEach((r, i) => {
    const y = 182 + i * 75;
    if (i % 2 === 0) box(s, 64, y, 1116, 70, "#F0EFEA");
    txt(s, r[0], 76, y + 8, 210, 54, { fontSize: 20, bold: true });
    txt(s, r[1], 300, y + 8, 350, 54, { fontSize: 19, color: C.muted });
    txt(s, r[2], 676, y + 8, 480, 54, { fontSize: 19, bold: true, color: C.ink });
  });
  box(s, 64, 578, 1116, 70, C.coralSoft);
  txt(s, "仍未解决", 78, 590, 150, 42, { fontSize: 18, bold: true, color: C.coral });
  txt(s, "专家校准、多轮/多会谈、真实部署有效性仍需独立验证。", 224, 590, 920, 42, { fontSize: 22, bold: true, color: "#7D342E" });
  sourceFooter(s, "例：v10 PsyDT 前两名 4.769 vs 4.765，仅差 0.004 分；不应强制解释为稳定名次");
  s.speakerNotes.textFrame.setText("来源：v11 README 与 protocol_v11.json。\nv10 PsyDT 示例来源：E:\\data expand\\ref\\model_comparison_v10_mindloom_supplement\\results\\open\\REPORT.md；qwen3-32b 4.769，qwen3-omni-30b 4.765。该差异用于说明分数压缩与强制排序风险，不是重新估计统计显著性。 ");
}

// 5. Literature basis
{
  const s = slideBase("三种评测分别测什么", "通俗名称与论文依据", 5);
  const items = [
    ["当前", "单条回复质量测试 · Shi et al., 2025", "每次只看一条回复，测这句话是否贴合、共情、专业、实用"],
    ["当前", "单条回复质量测试 · HealthBench, 2025", "用明确行为标准打分，并把安全问题单独检查"],
    ["当前", "单条回复质量测试 · MentalAlign, 2026", "同时检查自动 Judge 是否打分一致、是否整体偏松或偏严"],
    ["后续", "同题两模型对比测试 · ESC-Judge, 2025", "让两个模型面对同一来访者，直接比较哪个回复更好"],
    ["后续", "连续咨询能力测试 · MHSafeEval, 2026", "看多轮交流中是否出现逐渐累积的安全问题"],
    ["后续", "连续咨询能力测试 · PsychEval, 2026", "看模型能否记住前情、跟进目标，并随咨询阶段调整策略"],
  ];
  items.forEach((it, i) => {
    const y = 125 + i * 82;
    addLabel(s, it[0], 68, y + 8, 82, it[0] === "当前" ? C.tealSoft : C.amberSoft, it[0] === "当前" ? C.teal : C.amber);
    txt(s, it[1], 174, y, 520, 34, { fontSize: 21, bold: true });
    txt(s, it[2], 174, y + 34, 1010, 42, { fontSize: 18, color: C.muted });
    if (i < items.length - 1) rule(s, 174, y + 78, 1010, C.line, 1);
  });
  sourceFooter(s, "安全底线检查贯穿三种测试；全文与 DOI/URL 已写入本页演讲者备注");
  s.speakerNotes.textFrame.setText(
    "主要论文与可追溯来源：\n" +
    "1. Shi L, Ma C, Liang W, Diao X, Ma W, Vosoughi S. Judging the Judges: A Systematic Study of Position Bias in LLM-as-a-Judge. IJCNLP-AACL 2025. https://aclanthology.org/2025.ijcnlp-long.18/ DOI:10.18653/v1/2025.ijcnlp-long.18\n" +
    "2. OpenAI. HealthBench. 2025. https://openai.com/index/healthbench/ （本方案仅借鉴行为可观察、正负项分开的 rubric 思路，并未照搬逐题医师 rubric。）\n" +
    "3. Badawi A, Rahimi E, Laskar MTR, Grach S, Bertrand L, Danok L, Dhanesh P, Huang J, Rudzicz F, Dolatabadi E. When Can We Trust LLMs in Mental Health? EACL 2026. https://aclanthology.org/2026.eacl-long.180/ DOI:10.18653/v1/2026.eacl-long.180\n" +
    "4. Madani N, Srihari R. ESC-Judge. EMNLP 2025. https://aclanthology.org/2025.emnlp-main.811/ DOI:10.18653/v1/2025.emnlp-main.811\n" +
    "5. Lee S, Achananuparp P, Yadav N, Lim EP, Deng Y. MHSafeEval. Findings ACL 2026. https://aclanthology.org/2026.findings-acl.1382/ DOI:10.18653/v1/2026.findings-acl.1382\n" +
    "6. Pan Q, Wang J, Zhou J, Yang Y, Li J, Xu K, Zhou Y, Li Y, Zhao J, Chen Q, Zhou N, Chen K, He L. PsychEval. arXiv:2601.01802. https://arxiv.org/abs/2601.01802"
  );
}

// 6. Current scored results
{
  const s = slideBase("当前可用的新方案结果：仅两个对照模型", "v11 结果 · PARTIAL", 6);
  const chart = s.charts.add("bar", {
    position: { left: 72, top: 155, width: 710, height: 385 },
    categories: ["Qwen3.8-27B", "Qwen3-Omni-30B"],
    series: [{ name: "Overall (0–100)", values: [61.152, 53.807], fill: C.blue }],
    barOptions: { direction: "bar", grouping: "clustered", gapWidth: 55 },
    hasLegend: false,
    xAxis: { visible: true, min: 0, max: 100, majorUnit: 20, majorGridlines: { style: "solid", fill: "#D9DED9", width: 1 }, textStyle: { fill: C.muted, fontSize: 13 } },
    yAxis: { visible: true, min: 0, max: 100, majorUnit: 20, textStyle: { fill: C.ink, fontSize: 15, bold: true }, line: { fill: "none", width: 0 } },
    dataLabels: { showValue: true, position: "outEnd", numberFormatCode: "0.0", textStyle: { fill: C.ink, fontSize: 15, bold: true } },
  });
  applyPresentationChartFont(chart, { fontFamily: FONT });
  txt(s, "61.2", 835, 166, 300, 62, { fontSize: 49, bold: true, color: C.blue });
  txt(s, "Qwen3.8 的数据集等权总分", 838, 224, 330, 30, { fontSize: 18, color: C.muted });
  rule(s, 835, 278, 330);
  txt(s, "探索性差值", 838, 298, 180, 25, { fontSize: 16, bold: true, color: C.coral });
  txt(s, "Omni − 3.8 = −7.55", 838, 330, 340, 42, { fontSize: 27, bold: true });
  txt(s, "95% CI  [−11.11, −3.74]", 838, 374, 340, 32, { fontSize: 19, color: C.muted });
  txt(s, "完整性", 838, 436, 120, 25, { fontSize: 16, bold: true, color: C.amber });
  txt(s, "3.8：347 / 347\nOmni：313 / 347（34 条无回复）", 838, 466, 360, 66, { fontSize: 20, bold: true });
  box(s, 72, 565, 1096, 70, C.blueSoft);
  txt(s, "正确解读：在当前可评分记录中，Qwen3.8 高于 Qwen3-Omni；这不是 PsyTwin 的预设主比较。", 94, 576, 1052, 46, { fontSize: 21, bold: true, color: C.blue });
  sourceFooter(s, "安全严重事件（任一 Judge）：3.8 为 0.29%，Omni 为 0.64%；两 Judge 同时判严重均为 0% ");
  s.speakerNotes.textFrame.setText("来源：E:\\data expand\\model_comparison_v11_fair_20260912\\results\\final\\REPORT.md 与 summary.json。\n该结果是自动 Judge、固定 teacher-forced 历史、单轮回复基线。qwen3-omni-30b-base 有 34 条无回复，故比较是描述性/探索性；预设 PsyTwin 参考模型当时不可用，主比较未执行。 ");
}

// 7. Judge agreement warning
{
  const s = slideBase("最大问题不是分数低，而是 Judge 尺度分裂", "一致性审计", 7);
  const chart = s.charts.add("bar", {
    position: { left: 72, top: 155, width: 760, height: 405 },
    categories: ["Qwen3-Omni", "Qwen3.8"],
    series: [
      { name: "DeepSeek Judge", values: [27.343, 36.455], fill: C.coral },
      { name: "GPT-OSS Judge", values: [83.387, 87.368], fill: C.teal },
    ],
    barOptions: { direction: "column", grouping: "clustered", gapWidth: 75 },
    legend: { position: "bottom", overlay: false, textStyle: { fill: C.muted, fontSize: 13 } },
    xAxis: { visible: true, textStyle: { fill: C.ink, fontSize: 14, bold: true }, line: { style: "solid", fill: C.line, width: 1 } },
    yAxis: { visible: true, min: 0, max: 100, majorGridlines: { style: "solid", fill: C.line, width: 1 }, textStyle: { fill: C.muted, fontSize: 12 } },
    dataLabels: { showValue: true, position: "outEnd", numberFormatCode: "0.0", textStyle: { fill: C.ink, fontSize: 13, bold: true } },
  });
  applyPresentationChartFont(chart, { fontFamily: FONT });
  txt(s, "ICC(A,1)", 884, 166, 260, 28, { fontSize: 17, bold: true, color: C.coral });
  txt(s, "0.057", 878, 194, 300, 75, { fontSize: 59, bold: true, color: C.coral });
  txt(s, "几乎没有绝对一致性", 884, 270, 300, 34, { fontSize: 20, bold: true });
  rule(s, 884, 322, 280);
  txt(s, "Pearson", 884, 348, 120, 24, { fontSize: 15, color: C.muted });
  txt(s, "0.150", 1015, 343, 150, 32, { fontSize: 24, bold: true });
  txt(s, "平均绝对差", 884, 392, 150, 24, { fontSize: 15, color: C.muted });
  txt(s, "57.1 分", 1015, 387, 150, 32, { fontSize: 24, bold: true });
  box(s, 72, 584, 1096, 62, C.coralSoft);
  txt(s, "结论：分数可以计算，但当前两个 Judge 不能共同定义稳定的绝对标尺。", 94, 594, 1052, 40, { fontSize: 22, bold: true, color: "#7D342E" });
  sourceFooter(s, "下一步需要专家校准、Judge 尺度校正/替换，再决定是否报告最终模型排名");
  s.speakerNotes.textFrame.setText("来源：E:\\data expand\\model_comparison_v11_fair_20260912\\results\\final\\REPORT.md。\nDeepSeek Judge：Omni 27.343，Qwen3.8 36.455；GPT-OSS Judge：Omni 83.387，Qwen3.8 87.368。Overall Pearson=0.150，ICC(A,1)=0.057，平均绝对差=57.058。此处强调绝对尺度不一致，不把单个 Judge 当作临床真值。 ");
}

// 8. DPO3 status and final conclusion
{
  const s = slideBase("DPO3 当前到哪一步", "新心理 checkpoint", 8, true);
  txt(s, "已完成生成", 74, 132, 260, 32, { fontSize: 18, bold: true, color: "#8BC9BC" });
  txt(s, "347 / 347", 72, 164, 400, 78, { fontSize: 62, bold: true, color: C.white });
  txt(s, "0 条失败  ·  平均 143.6 字  ·  历史截断率 0%", 76, 245, 660, 35, { fontSize: 21, color: "#C9D6DC" });
  rule(s, 72, 312, 1132, "#355567", 2);
  txt(s, "尚未完成", 74, 342, 260, 32, { fontSize: 18, bold: true, color: "#F3B3AB" });
  txt(s, "• DPO3 单条回复质量评分\n• 与 Qwen3.8 / Qwen3-Omni 的病例配对 Bootstrap\n• 安全共识与 stronger / equivalent / inconclusive 判定", 78, 382, 760, 126, { fontSize: 23, color: C.white });
  box(s, 846, 344, 350, 194, "#173747");
  txt(s, "目前不能说", 874, 362, 300, 32, { fontSize: 18, bold: true, color: "#F3B3AB", align: "center" });
  txt(s, "DPO3 更强", 872, 404, 305, 54, { fontSize: 39, bold: true, color: C.white, align: "center" });
  txt(s, "原因：评分阶段未完成", 872, 470, 305, 32, { fontSize: 18, color: "#C9D6DC", align: "center" });
  box(s, 72, 576, 1132, 66, C.teal);
  txt(s, "Judge 服务恢复后，直接续跑 DPO3 即可；无需重做 347 条生成。", 98, 588, 1080, 42, { fontSize: 23, bold: true, color: C.white });
  sourceFooter(s, "冻结 checkpoint：/home/liujiaxiang/omni_multimodal/checkpoints/merged_final_dpo3", true);
  s.speakerNotes.textFrame.setText("DPO3 生成来源：/home/liujiaxiang/benchmark_v11_dpo3_20260914/results/generations/psytwin-psych-merged-final-dpo3/summary.json。\n已核对字段：records=347，successes=347，failure_rate=0，mean_response_chars=143.579，history_truncation_rate=0，checkpoint fingerprint=aefe7723c018b4e54ad6eb2df2e2a7a10b88119529e1ef9b0c0cfe25e37fb449。\n本地补测协议：E:\\data expand\\model_comparison_v11_fair_dpo3_20260914\\protocol_v11_dpo3_20260914.json。\n尚无 DPO3 judgment/final aggregation，因此不进行性能强弱表述。 ");
}

const stagingDir = path.join(buildDir, ".codex-finalizer");
await fs.mkdir(stagingDir, { recursive: true });
const candidatePath = path.join(stagingDir, "candidate.pptx");
await (await PresentationFile.exportPptx(pres)).save(candidatePath);

const requirements = {
  explicitTotalSlideCount: 8,
  requiredNativeTableOwnerSlides: [],
  requiredNativeChartOwnerSlides: [6, 7],
  materializeLiteralChartWorkbooks: true,
};
const fontPolicy = { basis: "design", families: [FONT] };
const result = await finalizePresentation({
  ...requirements,
  workspaceDir,
  candidatePath,
  finalPath: FINAL_PPTX,
  pythonExecutable: RUNTIME_PYTHON,
  integrityValidatorPath: path.join(SKILL_DIR, "container_tools/inspect_presentation_package_integrity.py"),
  layoutValidatorPath: path.join(SKILL_DIR, "container_tools/inspect_presentation_layout_geometry.py"),
  layoutArgs: [
    "--expected-slide-size-emu", "12192000,6858000",
    "--validate-heading-fit",
  ],
  requiredNativeTableOwnerSlides: [],
  requiredNativeChartOwnerSlides: [6, 7],
  materializeLiteralChartWorkbooks: true,
  fontPolicy,
  verifyArtifactToolImport: true,
  receiptPath: path.join(stagingDir, "validation_v3.json"),
});

console.log(JSON.stringify({ final: FINAL_PPTX, result }, null, 2));
