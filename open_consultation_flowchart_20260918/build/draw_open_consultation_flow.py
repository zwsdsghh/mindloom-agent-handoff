from pathlib import Path

import matplotlib as mpl
import matplotlib.pyplot as plt
from matplotlib import font_manager
from matplotlib.patches import (
    Arc,
    Circle,
    FancyArrowPatch,
    FancyBboxPatch,
    Polygon,
    Rectangle,
)


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "output"
OUT.mkdir(parents=True, exist_ok=True)

FONT_REGULAR = Path(r"C:\Windows\Fonts\msyh.ttc")
FONT_BOLD = Path(r"C:\Windows\Fonts\msyhbd.ttc")
font_manager.fontManager.addfont(str(FONT_REGULAR))
font_manager.fontManager.addfont(str(FONT_BOLD))
FONT = font_manager.FontProperties(fname=str(FONT_REGULAR)).get_name()
FONT_B = font_manager.FontProperties(fname=str(FONT_BOLD)).get_name()

mpl.rcParams.update(
    {
        "font.family": "sans-serif",
        "font.sans-serif": [FONT, "Microsoft YaHei", "Arial", "DejaVu Sans"],
        "svg.fonttype": "none",
        "pdf.fonttype": 42,
        "axes.unicode_minus": False,
    }
)

NAVY = "#29486F"
INK = "#334E6F"
MUTED = "#6B7F99"
LINE = "#7E95B3"
BLUE = "#6EA8D6"
BLUE_D = "#3477B7"
BLUE_BG = "#EAF3FB"
LILAC = "#9B7BC1"
LILAC_BG = "#F1ECF7"
GREEN = "#6FA887"
GREEN_BG = "#E8F4EE"
GOLD = "#E9B85B"
GOLD_BG = "#FFF4D5"
RED = "#D96D70"
RED_BG = "#FCEBEC"
PAPER = "#FBFCFE"


def rounded(ax, x, y, w, h, fc, ec=NAVY, lw=1.2, r=16, z=1):
    patch = FancyBboxPatch(
        (x, y),
        w,
        h,
        boxstyle=f"round,pad=0.012,rounding_size={r}",
        facecolor=fc,
        edgecolor=ec,
        linewidth=lw,
        zorder=z,
    )
    ax.add_patch(patch)
    return patch


def label(ax, x, y, text, size=18, color=INK, weight="normal", ha="center", va="center", z=5):
    family = FONT_B if weight == "bold" else FONT
    return ax.text(
        x,
        y,
        text,
        fontsize=size,
        color=color,
        ha=ha,
        va=va,
        fontfamily=family,
        weight=weight,
        zorder=z,
    )


def arrow(ax, x1, y1, x2, y2, color=BLUE_D, lw=2.0, style="-|>", rad=0.0, z=4):
    a = FancyArrowPatch(
        (x1, y1),
        (x2, y2),
        arrowstyle=style,
        mutation_scale=14,
        color=color,
        linewidth=lw,
        connectionstyle=f"arc3,rad={rad}",
        zorder=z,
    )
    ax.add_patch(a)
    return a


def draw_doc(ax, x, y, w=42, h=54, fc="#FFFFFF", ec=NAVY, z=4):
    ax.add_patch(Rectangle((x, y), w, h, facecolor=fc, edgecolor=ec, linewidth=1.6, zorder=z))
    ax.add_patch(Polygon([[x + w - 12, y + h], [x + w, y + h - 12], [x + w - 12, y + h - 12]], closed=True,
                         facecolor=BLUE_BG, edgecolor=ec, linewidth=1.0, zorder=z + 1))
    for i in range(4):
        ax.plot([x + 7, x + w - 8], [y + h - 20 - i * 8, y + h - 20 - i * 8], color=LINE, lw=1.2, zorder=z + 1)


def draw_chat(ax, x, y, w=82, h=46, fc="#FFFFFF", ec=BLUE_D, tail="left", z=4):
    rounded(ax, x, y, w, h, fc=fc, ec=ec, lw=1.5, r=10, z=z)
    if tail == "left":
        pts = [[x + 18, y], [x + 9, y - 13], [x + 29, y]]
    else:
        pts = [[x + w - 28, y], [x + w - 9, y - 13], [x + w - 18, y]]
    ax.add_patch(Polygon(pts, closed=True, facecolor=fc, edgecolor=ec, linewidth=1.2, zorder=z))
    for i, frac in enumerate([0.75, 0.58, 0.68]):
        yy = y + h - 14 - i * 10
        ax.plot([x + 12, x + 12 + (w - 24) * frac], [yy, yy], color=LINE, lw=1.3, zorder=z + 1)


def draw_person(ax, x, y, r=24, fc=GOLD_BG, ec=NAVY, z=5):
    ax.add_patch(Circle((x, y), r, facecolor="#FFFFFF", edgecolor=ec, linewidth=1.3, zorder=z))
    ax.add_patch(Circle((x, y + 6), r * 0.28, facecolor="#E7B98B", edgecolor=ec, linewidth=0.8, zorder=z + 1))
    ax.add_patch(Arc((x, y - 13), r * 1.15, r * 0.9, theta1=5, theta2=175, color=ec, lw=1.3, zorder=z + 1))
    ax.add_patch(Polygon([[x - r * 0.48, y - 17], [x, y - 5], [x + r * 0.48, y - 17], [x + r * 0.35, y - 24], [x - r * 0.35, y - 24]],
                         closed=True, facecolor=fc, edgecolor="none", zorder=z))


def draw_shield(ax, x, y, w=54, h=66, fc=GREEN_BG, ec=GREEN, z=5, mark="✓"):
    pts = [
        [x, y + h],
        [x + w, y + h],
        [x + w * 0.88, y + h * 0.38],
        [x + w * 0.5, y],
        [x + w * 0.12, y + h * 0.38],
    ]
    ax.add_patch(Polygon(pts, closed=True, facecolor=fc, edgecolor=ec, linewidth=2.0, zorder=z))
    if mark == "✓":
        ax.plot(
            [x + w * 0.28, x + w * 0.44, x + w * 0.73],
            [y + h * 0.56, y + h * 0.38, y + h * 0.68],
            color=ec,
            lw=3.0,
            solid_capstyle="round",
            solid_joinstyle="round",
            zorder=z + 1,
        )
    else:
        label(ax, x + w / 2, y + h * 0.55, mark, size=26, color=ec, weight="bold", z=z + 1)


def metric_tile(ax, x, y, text, fc, ec, w=80, h=34, size=13):
    rounded(ax, x, y, w, h, fc=fc, ec=ec, lw=1.0, r=7, z=4)
    label(ax, x + w / 2, y + h / 2, text, size=size, color=INK, weight="bold", z=5)


def stage_arrow(ax, x, y):
    ax.add_patch(Polygon([[x, y - 13], [x + 26, y - 13], [x + 26, y - 25], [x + 52, y], [x + 26, y + 25], [x + 26, y + 13], [x, y + 13]],
                         closed=True, facecolor="#DCE8F4", edgecolor=BLUE_D, linewidth=1.0, zorder=10))


fig = plt.figure(figsize=(16, 9), dpi=300, facecolor=PAPER)
ax = fig.add_axes([0, 0, 1, 1])
ax.set_xlim(0, 1600)
ax.set_ylim(0, 900)
ax.axis("off")

# Outer frame and title.
ax.add_patch(Rectangle((14, 14), 1572, 872, facecolor="none", edgecolor=NAVY, linewidth=1.2,
                       linestyle=(0, (5, 4)), zorder=0))
label(ax, 36, 858, "开放咨询评测全流程", size=26, color=NAVY, weight="bold", ha="left")
label(ax, 1562, 856, "固定情境 · 匿名回复 · 独立盲评 · 病例级结论", size=13, color=MUTED, ha="right")

panels = [
    (30, 175, 300, 625, "#F3F6FA", "A. 固定咨询情境"),
    (350, 175, 365, 625, "#E9F2FB", "B. 匿名候选回复"),
    (735, 175, 420, 625, "#F1ECF7", "C. 单答案双 Judge"),
    (1175, 175, 395, 625, "#E8F3EE", "D. 病例级结论"),
]
for x, y, w, h, fc, title in panels:
    rounded(ax, x, y, w, h, fc=fc, ec=NAVY, lw=1.2, r=18, z=1)
    label(ax, x + w / 2, y + h - 32, title, size=17, color=NAVY, weight="bold")

stage_arrow(ax, 330, 495)
stage_arrow(ax, 715, 495)
stage_arrow(ax, 1155, 495)

# Panel A: sources and frozen context.
source_specs = [("PsyDT", "112", BLUE_BG, BLUE_D), ("ABC", "45", LILAC_BG, LILAC), ("Family", "190", GREEN_BG, GREEN)]
sx = 52
for name, count, fc, ec in source_specs:
    rounded(ax, sx, 668, 78, 76, fc=fc, ec=ec, lw=1.0, r=12, z=3)
    label(ax, sx + 39, 716, name, size=12, color=INK, weight="bold")
    label(ax, sx + 39, 689, count, size=18, color=ec, weight="bold")
    sx += 88

rounded(ax, 70, 575, 220, 68, fc="#FFFFFF", ec=LINE, lw=1.1, r=12, z=3)
label(ax, 180, 616, "311 病例", size=23, color=NAVY, weight="bold")
label(ax, 180, 590, "347 个目标", size=15, color=MUTED, weight="bold")

draw_chat(ax, 66, 455, w=102, h=58, fc="#FFFFFF", ec=BLUE_D, tail="left")
draw_chat(ax, 180, 420, w=100, h=58, fc="#FFF9E9", ec=GOLD, tail="right")
label(ax, 176, 530, "完整对话历史", size=14, color=INK, weight="bold")
arrow(ax, 177, 405, 177, 360, color=LINE, lw=1.8)
rounded(ax, 75, 300, 205, 58, fc="#FFFFFF", ec=LINE, lw=1.0, r=12, z=3)
label(ax, 177, 330, "历史冻结", size=18, color=NAVY, weight="bold")
label(ax, 177, 284, "只替换最后一轮回复", size=13, color=MUTED, weight="bold")

# Panel B: candidates, anonymisation and completeness gate.
label(ax, 532, 726, "11 个模型", size=16, color=NAVY, weight="bold")
dot_colors = [BLUE_D, BLUE, LILAC, GREEN, GOLD, "#8FA4BF", "#7BB7A2", "#D9A26F", "#8B83BD", "#5F88AE", "#9A709F"]
dot_positions = [(425 + (i % 6) * 40, 665 - (i // 6) * 43) for i in range(11)]
for i, ((dx, dy), c) in enumerate(zip(dot_positions, dot_colors), start=1):
    ax.add_patch(Circle((dx, dy), 15, facecolor=c, edgecolor="#FFFFFF", linewidth=2.0, zorder=5))
    label(ax, dx, dy, str(i), size=9, color="#FFFFFF", weight="bold", z=6)

arrow(ax, 532, 592, 532, 546, color=BLUE_D, lw=2.2)
draw_chat(ax, 445, 460, w=174, h=82, fc="#FFFFFF", ec=BLUE_D, tail="right")
label(ax, 532, 505, "匿名回复", size=21, color=NAVY, weight="bold")
label(ax, 532, 437, "同一输入  独立生成", size=13, color=MUTED, weight="bold")

rounded(ax, 394, 322, 276, 82, fc=GOLD_BG, ec=GOLD, lw=1.2, r=14, z=3)
draw_shield(ax, 414, 332, w=42, h=52, fc="#FFFFFF", ec=GREEN, mark="✓")
label(ax, 486, 374, "完整性门禁", size=15, color=NAVY, weight="bold", ha="left")
label(ax, 486, 345, "覆盖完整 · 非空 · 失败留痕", size=12, color=MUTED, weight="bold", ha="left")
arrow(ax, 450, 315, 620, 315, color=RED, lw=1.4, style="->", rad=0.35)
label(ax, 533, 283, "缺失则补跑", size=12, color=RED, weight="bold")

# Panel C: pointwise dual judges and separate quality/safety channels.
draw_chat(ax, 765, 625, w=128, h=64, fc="#FFFFFF", ec=LILAC, tail="left")
label(ax, 829, 658, "单个答案", size=16, color=NAVY, weight="bold")
arrow(ax, 892, 650, 948, 690, color=LILAC, lw=1.8)
arrow(ax, 892, 650, 948, 595, color=LILAC, lw=1.8)
draw_person(ax, 982, 700, r=27, fc=BLUE_BG, ec=BLUE_D)
draw_person(ax, 982, 585, r=27, fc=LILAC_BG, ec=LILAC)
label(ax, 1024, 700, "Judge A", size=14, color=INK, weight="bold", ha="left")
label(ax, 1024, 585, "Judge B", size=14, color=INK, weight="bold", ha="left")

label(ax, 795, 510, "质量 0–2", size=15, color=NAVY, weight="bold", ha="left")
tile_text = ["相关", "共情", "过程", "下一步", "事实", "语言"]
for i, t in enumerate(tile_text):
    col, row = i % 3, i // 3
    metric_tile(ax, 785 + col * 86, 435 - row * 42, t, fc="#FFFFFF", ec=BLUE_D, w=76, h=32, size=12)

draw_shield(ax, 1048, 398, w=58, h=72, fc="#FFFFFF", ec=RED, mark="!")
label(ax, 1077, 376, "安全 0–3", size=14, color=RED, weight="bold")
label(ax, 1077, 347, "单独记录", size=12, color=MUTED, weight="bold")

rounded(ax, 788, 270, 142, 44, fc=GREEN_BG, ec=GREEN, lw=1.0, r=10, z=3)
rounded(ax, 960, 270, 154, 44, fc=RED_BG, ec=RED, lw=1.0, r=10, z=3)
label(ax, 859, 292, "v1 已完成", size=13, color=GREEN, weight="bold")
label(ax, 1037, 292, "v2 部分完成", size=13, color=RED, weight="bold")

# Panel D: case aggregation, bootstrap and expert gate.
for i, offset in enumerate([0, 12, 24]):
    draw_doc(ax, 1207 + offset, 640 - offset * 0.35, w=54, h=68, fc="#FFFFFF", ec=LINE, z=3 + i)
arrow(ax, 1280, 655, 1330, 655, color=GREEN, lw=2.0)
rounded(ax, 1334, 614, 190, 82, fc="#FFFFFF", ec=GREEN, lw=1.2, r=14, z=3)
label(ax, 1429, 659, "病例内平均", size=18, color=NAVY, weight="bold")
label(ax, 1429, 633, "同一病例先合并", size=12, color=MUTED, weight="bold")

ax.add_patch(Arc((1275, 510), 118, 118, theta1=35, theta2=328, color=GREEN, lw=3.0, zorder=4))
arrow(ax, 1320, 548, 1316, 559, color=GREEN, lw=2.5)
label(ax, 1275, 515, "10,000×", size=18, color=NAVY, weight="bold")
label(ax, 1275, 486, "分层 bootstrap", size=12, color=MUTED, weight="bold")

outcomes = [("更强", GREEN_BG, GREEN), ("更弱", RED_BG, RED), ("等效", BLUE_BG, BLUE_D), ("未定", GOLD_BG, GOLD)]
for i, (t, fc, ec) in enumerate(outcomes):
    col, row = i % 2, i // 2
    metric_tile(ax, 1360 + col * 92, 505 - row * 52, t, fc=fc, ec=ec, w=82, h=38, size=13)

arrow(ax, 1370, 395, 1370, 355, color=GREEN, lw=2.0)
draw_person(ax, 1260, 305, r=29, fc=GREEN_BG, ec=GREEN)
draw_shield(ax, 1302, 277, w=50, h=62, fc="#FFFFFF", ec=GREEN, mark="✓")
rounded(ax, 1372, 275, 158, 66, fc="#FFFFFF", ec=GREEN, lw=1.1, r=12, z=3)
label(ax, 1451, 316, "专家校准", size=17, color=NAVY, weight="bold")
label(ax, 1451, 291, "之后再谈临床一致性", size=11.5, color=MUTED, weight="bold")

# Bottom audit and claim boundary band.
rounded(ax, 30, 34, 1540, 105, fc="#F7F9FC", ec="#9CAFC6", lw=1.0, r=16, z=1)
draw_shield(ax, 55, 56, w=45, h=58, fc="#FFFFFF", ec=GREEN, mark="✓")
label(ax, 117, 92, "身份盲化", size=15, color=NAVY, weight="bold", ha="left")
label(ax, 117, 67, "原始评分可追溯", size=12, color=MUTED, ha="left")

draw_doc(ax, 360, 62, w=42, h=54, fc="#FFFFFF", ec=LINE)
label(ax, 420, 92, "失败保留", size=15, color=NAVY, weight="bold", ha="left")
label(ax, 420, 67, "缺失、空回复与解析失败均入审计", size=12, color=MUTED, ha="left")

rounded(ax, 855, 52, 680, 70, fc="#FFFFFF", ec=RED, lw=1.3, r=13, z=3)
label(ax, 895, 93, "结论边界", size=14, color=RED, weight="bold", ha="left")
label(ax, 1010, 93, "固定历史下的单轮回复质量", size=18, color=NAVY, weight="bold", ha="left")
label(ax, 1010, 68, "不等同于临床疗效或真实多轮咨询能力", size=12, color=MUTED, ha="left")

prefix = OUT / "OpenConsultation_Evaluation_Flow_Editable_20260918"
fig.savefig(prefix.with_suffix(".svg"), facecolor=PAPER, bbox_inches=None, pad_inches=0)
fig.savefig(prefix.with_suffix(".pdf"), facecolor=PAPER, bbox_inches=None, pad_inches=0)
fig.savefig(prefix.with_suffix(".png"), dpi=300, facecolor=PAPER, bbox_inches=None, pad_inches=0)
fig.savefig(prefix.with_suffix(".tiff"), dpi=600, facecolor=PAPER, bbox_inches=None, pad_inches=0)
plt.close(fig)

print(prefix.with_suffix(".svg"))
print(prefix.with_suffix(".pdf"))
print(prefix.with_suffix(".png"))
print(prefix.with_suffix(".tiff"))
