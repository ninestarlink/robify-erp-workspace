"""PDF 主题：字体、样式、表格、ER 关系图与页脚。"""

import os
from typing import Iterable, Sequence

from PIL import Image as PILImage
from reportlab.lib import colors
from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Flowable, Image, Paragraph, Table, TableStyle

INK = HexColor("#15203a")
INK_SOFT = HexColor("#2c3547")
MUTED = HexColor("#6b7488")
MUTED_2 = HexColor("#98a0b3")
ACCENT = HexColor("#4f63e8")
ACCENT_DEEP = HexColor("#3a4dd1")
MINT = HexColor("#189e88")
LINE = HexColor("#e3e7f2")
SOFT = HexColor("#f6f8fd")
SOFT_BLUE = HexColor("#eef1ff")
SOFT_MINT = HexColor("#e8f8f4")
AMBER = HexColor("#b97612")
SOFT_AMBER = HexColor("#fff6e7")

PAGE_W, PAGE_H = A4
MARGIN_X = 58
CONTENT_W = PAGE_W - MARGIN_X * 2

FONT = "CJK"
FONT_BOLD = "CJK-Bold"
FONT_MONO = "CJK-Mono"


def register_fonts() -> None:
    candidates = [
        ("C:/Windows/Fonts/msyh.ttc", "C:/Windows/Fonts/msyhbd.ttc"),
        ("C:/Windows/Fonts/simsun.ttc", "C:/Windows/Fonts/simsun.ttc"),
    ]
    for regular, bold in candidates:
        if os.path.exists(regular) and os.path.exists(bold):
            pdfmetrics.registerFont(TTFont(FONT, regular, subfontIndex=0))
            pdfmetrics.registerFont(TTFont(FONT_BOLD, bold, subfontIndex=0))
            pdfmetrics.registerFont(TTFont(FONT_MONO, regular, subfontIndex=0))
            return
    raise RuntimeError("未找到可用的中文字体（msyh.ttc）")


register_fonts()


def style(
    name: str,
    *,
    font: str = FONT,
    size: float = 9.5,
    leading: float = 15,
    color=INK_SOFT,
    before: float = 0,
    after: float = 6,
    align=TA_LEFT,
    **kwargs,
) -> ParagraphStyle:
    return ParagraphStyle(
        name,
        fontName=font,
        fontSize=size,
        leading=leading,
        textColor=color,
        spaceBefore=before,
        spaceAfter=after,
        alignment=align,
        wordWrap="CJK",
        **kwargs,
    )


S = {
    "eyebrow": style("eyebrow", size=8.2, leading=11, color=ACCENT, after=8),
    "cover_title": style("cover_title", font=FONT_BOLD, size=27, leading=34, color=INK, after=4),
    "cover_sub": style("cover_sub", size=13, leading=20, color=MUTED, after=12),
    "h1": style("h1", font=FONT_BOLD, size=15.5, leading=22, color=INK, before=16, after=7),
    "h2": style("h2", font=FONT_BOLD, size=11, leading=16, color=ACCENT_DEEP, before=10, after=4),
    "body": style("body", size=9.3, leading=15, after=5),
    "body_tight": style("body_tight", size=8.6, leading=13.2, after=3),
    "bullet": style("bullet", size=9.1, leading=14.6, after=2.5, leftIndent=12, bulletIndent=2),
    "small": style("small", size=7.7, leading=11.5, color=MUTED),
    "caption": style("caption", size=7.4, leading=10.5, color=MUTED_2, align=TA_CENTER, before=3, after=10),
    "cell": style("cell", size=8.2, leading=12, after=0),
    "cell_small": style("cell_small", size=7.5, leading=10.8, after=0),
    "cell_head": style("cell_head", font=FONT_BOLD, size=8.1, leading=11.5, color=colors.white, after=0),
    "code": ParagraphStyle(
        "code",
        fontName=FONT_MONO,
        fontSize=7.5,
        leading=11.2,
        textColor=HexColor("#33405e"),
        backColor=HexColor("#f7f9ff"),
        borderColor=LINE,
        borderWidth=0.6,
        borderPadding=7,
        spaceBefore=2,
        spaceAfter=8,
    ),
}


def P(text: str, name: str = "body") -> Paragraph:
    return Paragraph(text, S[name])


def h1(number: str, title: str) -> Paragraph:
    return Paragraph(
        f'<font color="#4f63e8" size="9">{number}</font>&nbsp;&nbsp;{title}',
        S["h1"],
    )


def bullets(items: Iterable[str], name: str = "bullet") -> list[Paragraph]:
    return [Paragraph(f"<bullet>&bull;</bullet>{item}", S[name]) for item in items]


def table(
    rows: Sequence[Sequence],
    widths: Sequence[float],
    *,
    header: bool = True,
    zebra: bool = True,
    align: str = "LEFT",
    pad: float = 5,
) -> Table:
    t = Table(rows, colWidths=list(widths), repeatRows=1 if header else 0)
    commands = [
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("ALIGN", (0, 0), (-1, -1), align),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), pad),
        ("BOTTOMPADDING", (0, 0), (-1, -1), pad),
        ("LINEBELOW", (0, 0), (-1, -1), 0.4, LINE),
        ("BOX", (0, 0), (-1, -1), 0.4, LINE),
    ]
    if header:
        commands += [
            ("BACKGROUND", (0, 0), (-1, 0), INK),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("TOPPADDING", (0, 0), (-1, 0), 6),
            ("BOTTOMPADDING", (0, 0), (-1, 0), 6),
        ]
    if zebra:
        for i in range(1, len(rows)):
            if i % 2 == 0:
                commands.append(("BACKGROUND", (0, i), (-1, i), HexColor("#fafbfe")))
    t.setStyle(TableStyle(commands))
    return t


def cell(text: str, *, bold: bool = False, color=None, small: bool = False) -> Paragraph:
    st = S["cell_small"] if small else S["cell"]
    if bold or color is not None:
        st = ParagraphStyle(
            "cell_variant",
            parent=st,
            fontName=FONT_BOLD if bold else st.fontName,
            textColor=color if color is not None else st.textColor,
        )
    return Paragraph(text, st)


def head_cell(text: str) -> Paragraph:
    return Paragraph(text, S["cell_head"])


def image(path: str, width: float) -> Image:
    with PILImage.open(path) as im:
        w, h = im.size
    return Image(path, width=width, height=width * h / w)


def caption(text: str) -> Paragraph:
    return Paragraph(text, S["caption"])


class Divider(Flowable):
    def __init__(self, width: float = CONTENT_W, color=LINE, thickness: float = 0.6):
        super().__init__()
        self.width = width
        self.color = color
        self.thickness = thickness
        self.height = 0

    def draw(self):
        self.canv.setStrokeColor(self.color)
        self.canv.setLineWidth(self.thickness)
        self.canv.line(0, 0, self.width, 0)


class ERDiagram(Flowable):
    """用矢量图形绘制四类业务对象的关系。"""

    def __init__(self, width: float = CONTENT_W, height: float = 205):
        super().__init__()
        self.width = width
        self.height = height

    def _box(self, x, y, w, h, title, sub, fill, stroke, title_color=INK):
        c = self.canv
        c.setFillColor(fill)
        c.setStrokeColor(stroke)
        c.setLineWidth(0.8)
        c.roundRect(x, y, w, h, 7, stroke=1, fill=1)
        c.setFillColor(title_color)
        c.setFont(FONT_BOLD, 9.2)
        c.drawString(x + 10, y + h - 17, title)
        c.setFillColor(MUTED)
        c.setFont(FONT, 6.9)
        c.drawString(x + 10, y + 10, sub)

    def _arrow(self, points, *, dashed=False, color=ACCENT, label="", lx=0, ly=0):
        c = self.canv
        c.saveState()
        c.setStrokeColor(color)
        c.setFillColor(color)
        c.setLineWidth(0.9)
        if dashed:
            c.setDash(3, 2.2)
        path = c.beginPath()
        path.moveTo(*points[0])
        for p in points[1:]:
            path.lineTo(*p)
        c.drawPath(path, stroke=1, fill=0)
        c.setDash()
        x1, y1 = points[-2]
        x2, y2 = points[-1]
        if abs(x2 - x1) >= abs(y2 - y1):
            direction = 1 if x2 > x1 else -1
            c.line(x2, y2, x2 - 5.5 * direction, y2 + 3)
            c.line(x2, y2, x2 - 5.5 * direction, y2 - 3)
        else:
            direction = 1 if y2 > y1 else -1
            c.line(x2, y2, x2 - 3, y2 - 5.5 * direction)
            c.line(x2, y2, x2 + 3, y2 - 5.5 * direction)
        if label:
            c.setFillColor(MUTED)
            c.setFont(FONT, 6.7)
            c.drawString(lx, ly, label)
        c.restoreState()

    def draw(self):
        c = self.canv
        c.saveState()
        c.translate(0, 0)

        # 坐标以左下角为原点
        self._box(190, 160, 170, 46, "Project 项目", "编号 / 负责人 / 状态 / 工单入口", SOFT_BLUE, HexColor("#d9e0ff"))
        self._box(8, 88, 135, 44, "TaskFlow 任务流", "有序 taskIds + dependencies", SOFT_AMBER, HexColor("#f2e2c4"))
        self._box(190, 88, 170, 44, "Task 任务", "负责人 / manualDone / checkpointIds", SOFT_MINT, HexColor("#cfece5"))
        self._box(395, 88, 120, 44, "Ticket 工单", "text / taskRef 块", HexColor("#f7f2ff"), HexColor("#e4d8f7"))
        self._box(190, 10, 170, 44, "Checkpoint 检查点", "必选 / done / file 元数据", HexColor("#f3f6fb"), HexColor("#dde4f0"))

        self._arrow([(275, 160), (275, 132)], label="1 : N", lx=281, ly=143)
        self._arrow([(190, 183), (75, 183), (75, 132)], label="1 : N", lx=84, ly=187)
        self._arrow([(360, 183), (455, 183), (455, 132)], label="1 : 1", lx=408, ly=187)
        self._arrow([(143, 110), (190, 110)], label="taskIds", lx=146, ly=114)
        self._arrow([(395, 110), (360, 110)], dashed=True, color=MINT, label="taskRef", lx=362, ly=114)
        self._arrow([(275, 88), (275, 54)], label="1 : N", lx=281, ly=68)

        c.setFillColor(MUTED_2)
        c.setFont(FONT, 6.6)
        c.drawString(8, 0, "所有实体按 id 规范化存储；任务流与工单只保存引用，不复制任务或检查点数据。")
        c.restoreState()


def on_page(canvas, doc):
    canvas.saveState()
    if doc.page > 1:
        canvas.setStrokeColor(LINE)
        canvas.setLineWidth(0.5)
        canvas.line(MARGIN_X, 36, PAGE_W - MARGIN_X, 36)
        canvas.setFillColor(MUTED_2)
        canvas.setFont(FONT, 7)
        canvas.drawString(MARGIN_X, 24, "ROBIFY · 前端技术考核 · 技术方案说明")
        canvas.drawRightString(PAGE_W - MARGIN_X, 24, f"{doc.page:02d}")
    canvas.restoreState()


def mmx(value: float) -> float:
    return value * mm
