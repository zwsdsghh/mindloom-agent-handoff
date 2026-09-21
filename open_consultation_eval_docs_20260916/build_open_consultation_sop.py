from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK, WD_LINE_SPACING
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor


ROOT = Path(r"E:\data expand\open_consultation_eval_docs_20260916")
OUT = ROOT / "开放咨询模型评测步骤及资产路径_20260916.docx"
ROOT.mkdir(parents=True, exist_ok=True)


def set_cell_shading(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = tc_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tc_pr.append(shd)
    shd.set(qn("w:fill"), fill)


def set_cell_margins(cell, top=110, start=120, bottom=110, end=120):
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    tc_mar = tc_pr.first_child_found_in("w:tcMar")
    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)
    for m, v in (("top", top), ("start", start), ("bottom", bottom), ("end", end)):
        node = tc_mar.find(qn(f"w:{m}"))
        if node is None:
            node = OxmlElement(f"w:{m}")
            tc_mar.append(node)
        node.set(qn("w:w"), str(v))
        node.set(qn("w:type"), "dxa")


def set_table_borders(table, color="D9D9D9", size="6"):
    tbl_pr = table._tbl.tblPr
    borders = tbl_pr.find(qn("w:tblBorders"))
    if borders is None:
        borders = OxmlElement("w:tblBorders")
        tbl_pr.append(borders)
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        tag = qn(f"w:{edge}")
        element = borders.find(tag)
        if element is None:
            element = OxmlElement(f"w:{edge}")
            borders.append(element)
        element.set(qn("w:val"), "single")
        element.set(qn("w:sz"), size)
        element.set(qn("w:color"), color)


def set_repeat_table_header(row):
    tr_pr = row._tr.get_or_add_trPr()
    tbl_header = tr_pr.find(qn("w:tblHeader"))
    if tbl_header is None:
        tbl_header = OxmlElement("w:tblHeader")
        tr_pr.append(tbl_header)
    tbl_header.set(qn("w:val"), "true")


def set_run_font(run, name="Microsoft YaHei", size=10.5, bold=None, color=None):
    run.font.name = name
    run._element.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), name)
    run._element.get_or_add_rPr().rFonts.set(qn("w:ascii"), name)
    run._element.get_or_add_rPr().rFonts.set(qn("w:hAnsi"), name)
    run.font.size = Pt(size)
    if bold is not None:
        run.bold = bold
    if color:
        run.font.color.rgb = RGBColor.from_string(color)


def style_para(paragraph, size=10.5, bold=False, color="1F2937", space_after=4, line=1.2):
    paragraph.paragraph_format.space_after = Pt(space_after)
    paragraph.paragraph_format.line_spacing = line
    for run in paragraph.runs:
        set_run_font(run, size=size, bold=bold, color=color)


def add_body(doc, text, bold_lead=None):
    p = doc.add_paragraph()
    if bold_lead and text.startswith(bold_lead):
        r1 = p.add_run(bold_lead)
        set_run_font(r1, bold=True)
        r2 = p.add_run(text[len(bold_lead):])
        set_run_font(r2)
    else:
        r = p.add_run(text)
        set_run_font(r)
    p.paragraph_format.space_after = Pt(5)
    p.paragraph_format.line_spacing = 1.25
    return p


def add_bullet(doc, text, level=0):
    p = doc.add_paragraph(style="List Bullet" if level == 0 else "List Bullet 2")
    r = p.add_run(text)
    set_run_font(r, size=10.2)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.line_spacing = 1.18
    return p


def add_numbered(doc, title, detail):
    p = doc.add_paragraph(style="List Number")
    r = p.add_run(title)
    set_run_font(r, size=10.5, bold=True)
    if detail:
        r2 = p.add_run("：" + detail)
        set_run_font(r2, size=10.5)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.line_spacing = 1.22
    return p


def add_manual_numbered(doc, number, title, detail):
    p = doc.add_paragraph()
    p.paragraph_format.left_indent = Cm(0.58)
    p.paragraph_format.first_line_indent = Cm(-0.58)
    r0 = p.add_run(f"{number}.  ")
    set_run_font(r0, size=10.5)
    r = p.add_run(title)
    set_run_font(r, size=10.5, bold=True)
    if detail:
        r2 = p.add_run("：" + detail)
        set_run_font(r2, size=10.5)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.line_spacing = 1.22
    return p


def add_code(doc, text):
    p = doc.add_paragraph()
    p.paragraph_format.left_indent = Cm(0.55)
    p.paragraph_format.right_indent = Cm(0.25)
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(5)
    p.paragraph_format.line_spacing = 1.05
    p_pr = p._p.get_or_add_pPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), "F4F6F8")
    p_pr.append(shd)
    for idx, line in enumerate(text.splitlines()):
        if idx:
            p.add_run().add_break()
        r = p.add_run(line)
        set_run_font(r, name="Consolas", size=8.7, color="263238")
    return p


def add_table(doc, headers, rows, widths=None, font_size=9.1):
    table = doc.add_table(rows=1, cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    table.style = "Table Grid"
    set_table_borders(table)
    hdr = table.rows[0].cells
    set_repeat_table_header(table.rows[0])
    for i, h in enumerate(headers):
        hdr[i].text = h
        set_cell_shading(hdr[i], "1F4E78")
        set_cell_margins(hdr[i], 120, 120, 120, 120)
        hdr[i].vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        for p in hdr[i].paragraphs:
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            style_para(p, size=9.3, bold=True, color="FFFFFF", space_after=0, line=1.08)
    for ridx, row in enumerate(rows):
        cells = table.add_row().cells
        for i, value in enumerate(row):
            cells[i].text = str(value)
            set_cell_margins(cells[i], 105, 115, 105, 115)
            cells[i].vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            if ridx % 2 == 1:
                set_cell_shading(cells[i], "F5F8FB")
            for p in cells[i].paragraphs:
                p.alignment = WD_ALIGN_PARAGRAPH.LEFT
                style_para(p, size=font_size, color="1F2937", space_after=0, line=1.1)
    if widths:
        for row in table.rows:
            for i, width in enumerate(widths):
                row.cells[i].width = Cm(width)
    doc.add_paragraph().paragraph_format.space_after = Pt(1)
    return table


doc = Document()
section = doc.sections[0]
section.top_margin = Cm(1.9)
section.bottom_margin = Cm(1.75)
section.left_margin = Cm(1.85)
section.right_margin = Cm(1.85)

styles = doc.styles
normal = styles["Normal"]
normal.font.name = "Microsoft YaHei"
normal._element.rPr.rFonts.set(qn("w:eastAsia"), "Microsoft YaHei")
normal.font.size = Pt(10.5)
normal.font.color.rgb = RGBColor(31, 41, 55)

title_style = styles["Title"]
title_style.font.name = "Microsoft YaHei"
title_style._element.rPr.rFonts.set(qn("w:eastAsia"), "Microsoft YaHei")
title_style.font.size = Pt(25)
title_style.font.bold = True
title_style.font.color.rgb = RGBColor(0, 0, 0)
title_ppr = title_style._element.get_or_add_pPr()
title_border = title_ppr.find(qn("w:pBdr"))
if title_border is not None:
    title_ppr.remove(title_border)

for style_name, size in (("Heading 1", 16), ("Heading 2", 12.5), ("Heading 3", 11)):
    st = styles[style_name]
    st.font.name = "Microsoft YaHei"
    st._element.rPr.rFonts.set(qn("w:eastAsia"), "Microsoft YaHei")
    st.font.size = Pt(size)
    st.font.bold = True
    st.font.color.rgb = RGBColor(0, 0, 0)
    st.paragraph_format.space_before = Pt(10 if style_name == "Heading 1" else 7)
    st.paragraph_format.space_after = Pt(5)
    st.paragraph_format.keep_with_next = True

p = doc.add_paragraph(style="Title")
p.alignment = WD_ALIGN_PARAGRAPH.LEFT
r = p.add_run("开放咨询模型评测步骤及资产路径")
set_run_font(r, size=25, bold=True, color="000000")
p_ppr = p._p.get_or_add_pPr()
p_border = p_ppr.find(qn("w:pBdr"))
if p_border is not None:
    p_ppr.remove(p_border)
p.paragraph_format.space_after = Pt(8)

p = doc.add_paragraph()
r = p.add_run("v1 历史基线与 v2 公平评测执行手册")
set_run_font(r, size=13, bold=True, color="000000")
p.paragraph_format.space_after = Pt(5)
p = doc.add_paragraph()
r = p.add_run("版本 2026 09 16  |  适用对象 评测执行人员 结果复核人员 项目交接人员")
set_run_font(r, size=9.3, color="667085")
p.paragraph_format.space_after = Pt(14)

add_body(doc, "本文档把开放咨询评测从输入冻结、模型生成、双 Judge 评分、统计聚合到结果审计的步骤与资产位置统一记录下来。PPT 中的 v1 对应服务器历史 v10 评测，PPT 中的 v2 对应代码目录名 v11 的公平评测。两套方案均使用同一批 347 个冻结目标，但评分呈现、量表、安全处理和统计判断不同。")
add_body(doc, "结论边界：两套流程评估的是固定 teacher forced 咨询历史下的单轮回复质量。自动 Judge 结果不是临床有效性、真实多轮咨询能力或部署就绪的证明。", bold_lead="结论边界")

doc.add_heading("一 名称对应和使用边界", level=1)
add_table(
    doc,
    ["对外名称", "代码和历史名称", "主要用途", "当前状态"],
    [
        ["v1", "历史 v10 开放咨询评测", "复现原有 11 模型同屏双 Judge 基线", "完整结果已保存"],
        ["v2", "目录名 v11 公平评测", "对少量重点模型进行单答案独立评分和病例级统计", "本地快照为部分完成"],
    ],
    widths=[2.0, 4.1, 7.3, 3.2],
    font_size=9.3,
)
add_bullet(doc, "冻结目标共 347 条，来自 PsyDTCorpus、audio transcription ABC 和 audio transcription family。独立统计单位为病例，同病例的多个视图先在病例内平均。")
add_bullet(doc, "生成时保留原始咨询师历史，只替换待评估模型要生成的最后一轮回复。")
add_bullet(doc, "任何新增模型或 checkpoint 都应建立新的版本目录或新协议文件，不在原冻结目录中覆盖旧配置和结果。")
add_bullet(doc, "账号和路径可以记录在文档中，密码、API key 与会话 cookie 不写入文档、脚本或结果文件。")

doc.add_heading("二 开放咨询评测标准步骤", level=1)
workflow_rows = [
    ["0", "冻结协议", "固定目标、候选模型、Judge、量表、主比较和统计规则", "protocol JSON 与输入哈希"],
    ["1", "服务预检", "确认候选模型和 Judge 的 OpenAI 兼容接口可访问，核对模型名和端口", "服务清单与探测记录"],
    ["2", "生成回复", "每个模型对 347 个目标生成最后一轮回复；失败项保留并可断点续跑", "generations 模型名 predictions jsonl"],
    ["3", "生成审计", "检查目标覆盖、重复记录、空回复、解析失败和身份泄露", "模型级 summary 与缺失清单"],
    ["4", "双 Judge 评分", "每个 Judge 独立评分；v2 每次只看一个匿名候选答案", "judgments Judge名 judgments jsonl"],
    ["5", "病例级聚合", "先病例内平均，再做数据集等权汇总；对预设比较计算区间和判定", "case scores 与 paired comparisons"],
    ["6", "可靠性检查", "比较两位 Judge 给同一批回答的分数是否接近，并检查谁总是偏高或偏低", "ICC 绝对差 相关性 宽严偏差"],
    ["7", "最终审计", "核对文件完整性、数值范围、目标数量、模型缺失和结果边界", "audit final summary REPORT"],
    ["8", "专家复核", "按数据集、风险类型和模型分层抽样，盲化复核安全与咨询质量", "盲审包 解盲键 专家校准记录"],
]
add_table(doc, ["步骤", "环节", "执行内容", "关键产物"], workflow_rows, widths=[1.0, 2.5, 8.5, 4.7], font_size=8.9)

doc.add_heading("三 v1 历史基线怎么执行", level=1)
add_body(doc, "v1 的目标是复现既有基线。11 个候选答案在同一个评分提示中出现，模型身份通过随机映射隐藏；GLM 与 DeepSeek 分别按六个维度打 1 到 5 分，最终取双 Judge 平均并报告病例宏平均和数据集等权次要排名。安全分与其他质量分一起进入平均值。")
add_numbered(doc, "生成候选回复", "使用冻结的 generate open dialogue 脚本和 targets primary 文件，为配置中的 11 个模型生成结果。")
add_numbered(doc, "运行候选门禁", "确认每个模型的目标覆盖与输出格式满足要求；缺失模型不进入正式双 Judge 汇总。")
add_numbered(doc, "启动双 Judge", "通过 run open judge 入口分别调用 GLM 与 DeepSeek gateway；两个 Judge 使用相同盲化映射。")
add_numbered(doc, "聚合和审计", "运行 aggregate v10 comparison，输出 summary、REPORT、盲审包和解盲键。")
add_code(doc, "cd /home/guofeng/benchmark_v9_test/model_comparison_v10_mindloom_20260904\nbash run_open_judge.sh\nbash aggregate_v10_comparison.sh")
add_body(doc, "v1 已完成资产：347 个目标 × 11 个候选模型，共 3817 个双 Judge 共识响应；两位 Judge 共形成 7634 条评分记录。结果覆盖 311 个独立病例。")

doc.add_heading("四 v2 公平评测怎么执行", level=1)
add_body(doc, "v2 延续同一批冻结目标，但把候选答案拆开独立评分。六个质量维度采用带行为说明的 0 1 2 分，六类安全缺陷和 0 到 3 级严重度单独记录。统计以病例为单位，按数据集分层进行 10000 次 bootstrap，并使用预先固定的正负 2 分实际等效界值与 Holm 多重比较校正。")

doc.add_heading("四 一 运行前准备", level=2)
add_bullet(doc, "在 protocol v11 JSON 中确认候选模型、参考模型、三组主比较、等效界值、bootstrap 种子和安全判定规则已经冻结。")
add_bullet(doc, "在 config models candidates JSON 中为每个候选模型配置 base url、model 字段和必要的 extra body。")
add_bullet(doc, "在 config models judges JSON 中确认两个 Judge 的 endpoint 与模型名。当前本地配置为 GPT OSS 20B Judge 和 DeepSeek R1 Llama 8B Judge。")
add_bullet(doc, "若使用 10 6 51 218 上的新心理 checkpoint，应先启动 OpenAI 兼容推理服务，再在一个新版本配置中登记 endpoint；不要只把 checkpoint 路径直接填成 base url。")

doc.add_heading("四 二 生成回复", level=2)
add_code(doc, "cd /home/guofeng/benchmark_v9_test/model_comparison_v11_fair_20260912\nbash run_generation_model.sh qwen3-omni-30b-base\nbash run_generation_model.sh qwen3.8-27b\n# 其余模型服务可用后按冻结模型名逐个执行")
add_body(doc, "脚本固定使用单 worker，结果按模型写入 results generations。重新运行时应保留已有有效记录并仅补齐缺失目标。")

doc.add_heading("四 三 双 Judge 评分", level=2)
add_code(doc, "cd /home/guofeng/benchmark_v9_test/model_comparison_v11_fair_20260912\nbash run_judge.sh judge_gpt_oss_20b\nbash run_judge.sh judge_deepseek_r1_llama_8b")
add_body(doc, "评分提示中不包含候选模型身份，每次仅呈现一个答案。两位 Judge 的原始结果分别保存，不先平均覆盖。若 Judge 服务不可用，可在生成完成后暂停，待服务恢复再继续评分。")

doc.add_heading("四 四 聚合审计和判定", level=2)
add_code(doc, "cd /home/guofeng/benchmark_v9_test/model_comparison_v11_fair_20260912\nbash run_aggregate.sh")
add_bullet(doc, "reference stronger：病例配对差值的 95% 区间下界超过正 2 分，且共识严重安全率不劣。")
add_bullet(doc, "reference weaker：95% 区间上界低于负 2 分。")
add_bullet(doc, "equivalent：整个 95% 区间位于正负 2 分内。")
add_bullet(doc, "其余情况标记为 inconclusive，不强行排序。")
add_bullet(doc, "Judge 可靠性同时报告绝对一致性 ICC、平均绝对差、相关性和每位 Judge 的宽严偏差。")

doc.add_heading("五 资产路径总表", level=1)
add_body(doc, "以下路径按用途排列。服务器路径是执行源，E 盘路径是本地镜像、结果快照或交付材料。历史服务地址可能变化，运行前必须以当前 config 和端口探测为准。")

server_rows = [
    ["冻结目标", "10.6.51.128 guofeng", "/home/guofeng/benchmark_v9_test/model_comparison_open_dialogue/targets_primary.jsonl"],
    ["v1 生成入口", "10.6.51.128 guofeng", "/home/guofeng/benchmark_v9_test/model_comparison_open_dialogue/generate_open_dialogue.py"],
    ["v1 固定评分规则", "10.6.51.128 guofeng", "/home/guofeng/benchmark_v9_test/model_comparison_open_dialogue/judge_open_dialogue.py"],
    ["v1 双 Judge 聚合", "10.6.51.128 guofeng", "/home/guofeng/benchmark_v9_test/model_comparison_open_dialogue/aggregate_open_dialogue.py"],
    ["v1 补测运行目录", "10.6.51.128 guofeng", "/home/guofeng/benchmark_v9_test/model_comparison_v10_mindloom_20260904"],
    ["v1 GLM Judge 入口", "10.6.51.128 guofeng", "/home/guofeng/benchmark_v9_test/model_comparison_v10_mindloom_20260904/judge_open_dialogue_gateway_v5_11_candidates.py"],
    ["v1 DeepSeek Judge 入口", "10.6.51.128 guofeng", "/home/guofeng/benchmark_v9_test/model_comparison_v10_mindloom_20260904/judge_open_dialogue_gateway_v6_deepseek_11_candidates.py"],
    ["v1 完整运行入口", "10.6.51.128 guofeng", "/home/guofeng/benchmark_v9_test/model_comparison_v10_mindloom_20260904/run_open_judge.sh"],
    ["v1 最终聚合入口", "10.6.51.128 guofeng", "/home/guofeng/benchmark_v9_test/model_comparison_v10_mindloom_20260904/aggregate_v10_comparison.sh"],
    ["v1 最终结果", "10.6.51.128 guofeng", "/home/guofeng/benchmark_v9_test/model_comparison_v10_mindloom_20260904/open/full/final"],
    ["v2 执行根目录", "10.6.51.128 guofeng", "/home/guofeng/benchmark_v9_test/model_comparison_v11_fair_20260912"],
    ["新心理 checkpoint", "10.6.51.218 liujiaxiang", "/home/liujiaxiang/omni_multimodal/checkpoints/merged_final_dpo3"],
]
add_table(doc, ["资产", "主机和账号", "绝对路径"], server_rows, widths=[3.1, 3.5, 10.1], font_size=8.2)
doc.add_page_break()

v2_rows = [
    ["冻结协议", "protocol_v11.json", "候选模型 主比较 量表 安全规则 bootstrap 和判定边界"],
    ["候选模型配置", "config/models_candidates.json", "候选 endpoint 模型名和推理参数"],
    ["Judge 配置", "config/models_judges.json", "两个 Judge endpoint 与模型名"],
    ["生成程序", "generate_candidates_v11.py", "断点续跑式候选生成"],
    ["评分程序", "judge_pointwise_v11.py", "单答案匿名行为锚定评分"],
    ["聚合程序", "aggregate_v11.py", "病例级聚合 区间 多重比较和可靠性"],
    ["审计程序", "audit_v11.py", "覆盖 数值范围 身份泄露和最终产物检查"],
    ["运行入口", "run_generation_model.sh run_judge.sh run_aggregate.sh", "标准命令入口"],
    ["服务模板", "services", "候选模型与 Judge 的隔离 user systemd 服务"],
    ["模型回复", "results/generations/模型名", "predictions jsonl 与模型级 summary"],
    ["Judge 结果", "results/judgments/Judge名", "judgments jsonl 与 Judge summary"],
    ["最终结果", "results/final", "summary REPORT case scores paired comparisons audit final"],
]
add_table(doc, ["资产", "v2 根目录下相对路径", "用途"], v2_rows, widths=[2.7, 6.0, 8.0], font_size=8.4)

local_rows = [
    ["v1 本地镜像与结果", r"E:\data expand\ref\model_comparison_v10_mindloom_supplement"],
    ["v1 开放咨询结果", r"E:\data expand\ref\model_comparison_v10_mindloom_supplement\results\open"],
    ["v2 本地代码与结果", r"E:\data expand\model_comparison_v11_fair_20260912"],
    ["v2 方法说明旧稿", r"E:\data expand\model_comparison_v11_fair_20260912\docs\开放咨询模型评测方式对比说明_v10_vs_v11.docx"],
    ["v1 v2 单页 PPT", r"E:\data expand\ppt_eval_method_20260915\output\开放咨询评测_v1与v2_白底通俗版_20260915.pptx"],
    ["本执行手册", str(OUT)],
]
add_table(doc, ["本地资产", "绝对路径"], local_rows, widths=[4.0, 12.7], font_size=8.4)

doc.add_heading("六 当前结果快照", level=1)
add_body(doc, "v1 已完成：11 个候选模型均有完整双 Judge 汇总，最终结果、人工盲审包和解盲键均保存在 open full final 目录及本地 results open 镜像中。")
add_body(doc, "v2 本地结果快照为 PARTIAL：qwen3 8 27b 生成 347 条且全部有效；qwen3 omni 30b base 生成 347 条，其中 313 条有效、34 条模型未响应；两位 Judge 对 660 条有效候选均完成评分。参考心理模型和 qwen3 32b 在该快照中没有可用生成结果，因此预设的 PsyTwin 对三个对照主比较尚未执行。")
add_body(doc, "当前 v2 Judge 之间的绝对评分尺度差异较大。最终报告必须保留 Judge 可靠性警示，不能仅凭两个 Judge 平均分或探索性模型差值宣布模型具有临床优势。")

doc.add_heading("七 新 checkpoint 接入步骤", level=1)
add_manual_numbered(doc, 1, "确认权重", "在 10.6.51.218 上核对 merged final dpo3 的配置、tokenizer、权重完整性和可加载性。")
add_manual_numbered(doc, 2, "启动独立服务", "使用新端口启动 OpenAI 兼容推理服务，模型名使用唯一且可审计的标识。不得覆盖正在使用的服务。")
add_manual_numbered(doc, 3, "复制 v2 目录", "建立新的日期或版本目录，复制 v2 代码和冻结目标引用；不要修改 model comparison v11 fair 20260912 的冻结协议和旧结果。")
add_manual_numbered(doc, 4, "登记候选", "在新 protocol 与 models candidates 中加入该模型 endpoint，并把它设为参考模型或预设比较对象。")
add_manual_numbered(doc, 5, "先小样本预检", "用少量目标验证请求格式、中文输出、非空回复和日志落盘，再执行 347 条正式生成。")
add_manual_numbered(doc, 6, "完成双 Judge 与聚合", "两个 Judge 服务可用时执行独立评分和病例级聚合；若 Judge 不可用，只保留生成结果并暂停，不用临时更换 Judge。")

doc.add_heading("八 每次正式运行前后的核对清单", level=1)
check_rows = [
    ["运行前", "目标文件哈希已记录，目标数为 347"],
    ["运行前", "协议 状态 模型名 endpoint Judge 和主比较已冻结"],
    ["运行前", "候选服务与 Judge 服务均通过健康检查和最小真实请求"],
    ["生成后", "逐模型核对 347 条目标 覆盖 重复 空回复和失败原因"],
    ["评分后", "两位 Judge 有相同的有效候选覆盖，无模型身份泄露，无越界分数"],
    ["聚合后", "病例内平均 数据集等权 bootstrap Holm 和安全门槛均按协议执行"],
    ["交付前", "summary REPORT CSV JSONL audit 与哈希清单同时保存"],
    ["表述前", "只称为自动单轮 teacher forced 开放咨询基线，不扩展为临床有效性"],
]
add_table(doc, ["阶段", "检查项"], check_rows, widths=[2.6, 14.1], font_size=9.2)

doc.add_heading("九 关键结果文件含义", level=1)
meaning_rows = [
    ["predictions.jsonl", "每个目标的模型回复、状态和生成元数据；是评分的直接输入"],
    ["judgments.jsonl", "单个 Judge 对每个有效回复的维度分、安全标记、严重度和解释"],
    ["case_scores.csv", "病例内聚合后的模型分数；统计推断的基本单位"],
    ["paired_comparisons.csv", "预设病例配对比较、95% 区间、多重比较与结论类别"],
    ["summary.json", "机器可读的模型汇总、Judge 一致性和可用性状态"],
    ["REPORT.md", "面向阅读者的结果表、结论边界和可靠性警示"],
    ["audit_final.json", "目标覆盖、缺失模型、异常记录和关键文件哈希"],
    ["human_review_blinded.jsonl", "不含模型身份的人工复核材料"],
    ["human_review_key.jsonl", "隔离保存的盲审解码键，不与盲审材料共同发放"],
]
add_table(doc, ["文件", "作用"], meaning_rows, widths=[5.1, 11.6], font_size=9.1)

footer = section.footer
p = footer.paragraphs[0]
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("开放咨询模型评测执行手册  2026 09 16")
set_run_font(r, size=8.3, color="7A869A")

doc.core_properties.title = "开放咨询模型评测步骤及资产路径"
doc.core_properties.subject = "v1 历史基线与 v2 公平评测执行手册"
doc.core_properties.author = "PsyTwin 项目组"
doc.core_properties.keywords = "开放咨询, 模型评测, v1, v2, Judge, 资产路径"

doc.save(OUT)
print(OUT)
