"""生成 ROBIFY 前端技术考核《技术方案说明》PDF。"""

import os
import tempfile

from reportlab.lib.pagesizes import A4
from reportlab.platypus import (
    KeepTogether,
    PageBreak,
    Paragraph,
    Preformatted,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from pdf_theme import (
    ACCENT,
    AMBER,
    CONTENT_W,
    Divider,
    ERDiagram,
    MARGIN_X,
    MINT,
    S,
    bullets,
    caption,
    cell,
    h1,
    head_cell,
    image,
    on_page,
    table,
)

SHOT_DIR = tempfile.gettempdir()
SHOT_MAIN = os.path.join(SHOT_DIR, "robify-desktop-final.png")
SHOT_UNLOCKED = os.path.join(SHOT_DIR, "robify-unlocked-view.png")
SHOT_MOBILE = os.path.join(SHOT_DIR, "robify-mobile-final.png")
SHOT_TICKET = os.path.join(SHOT_DIR, "robify-ticket-view.png")

REPO = "https://github.com/ninestarlink/robify-erp-workspace"
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "docs", "ROBIFY-技术方案.pdf")


def build() -> None:
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    doc = SimpleDocTemplate(
        OUT,
        pagesize=A4,
        leftMargin=MARGIN_X,
        rightMargin=MARGIN_X,
        topMargin=42,
        bottomMargin=46,
        title="ROBIFY 前端技术考核 · 技术方案说明",
        author="前端工程师候选人",
        subject="AGV 导航项目 ERP 工作台",
    )
    story = []

    # ---------------- 封面 ----------------
    story.append(Spacer(1, 12))
    story.append(Paragraph("ROBIFY / FRONTEND ENGINEERING ASSESSMENT", S["eyebrow"]))
    story.append(Paragraph("AGV 导航项目<br/>ERP 工作台", S["cover_title"]))
    story.append(Paragraph("技术方案说明 · 项目 / 任务流 / 检查点 / 在线工单", S["cover_sub"]))
    story.append(Divider(width=86, color=ACCENT, thickness=2))
    story.append(Spacer(1, 10))

    meta = Table(
        [
            [cell("技术栈", bold=True), cell("React 18 · TypeScript 5 · Vite 6 · LocalStorage")],
            [cell("考核类型", bold=True), cell("4 小时远程限时 · 独立完成 · 允许 AI 辅助")],
            [cell("代码仓库", bold=True), cell(f'<link href="{REPO}" color="#3a4dd1">{REPO}</link>')],
            [cell("提交日期", bold=True), cell("2026-12-04")],
        ],
        colWidths=[74, CONTENT_W - 74],
    )
    meta.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 4),
                ("TOPPADDING", (0, 0), (-1, -1), 3),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
            ]
        )
    )
    story.append(meta)
    story.append(Spacer(1, 12))
    story.append(image(SHOT_MAIN, 430))
    story.append(caption("项目工作台实机截图：项目概览、任务流依赖、独立任务与检查点在同一视图内完成操作。"))
    story.append(PageBreak())

    # ---------------- 01 概览 ----------------
    story.append(h1("01", "交付概览"))
    story.append(
        Paragraph(
            "本方案交付一个可运行的 ERP 项目管理前端原型，围绕虚构的 AGV 导航前端研发项目，"
            "把「项目概览 → 任务流 → 任务卡片 → 检查点 → 附件」压缩在同一个项目工作空间中。"
            "所有进度由检查点实时派生，任务流依赖由可维护的数据结构驱动，项目页与在线工单共用同一状态源。",
            S["body"],
        )
    )
    story.append(Spacer(1, 4))

    rows = [
        [head_cell("模块"), head_cell("实现要点"), head_cell("状态")],
        [
            cell("项目列表与展开概览"),
            cell("编号、名称、负责人、状态、创建日期、工单入口、任务/检查点双进度；展开后同视图呈现任务流与独立任务。"),
            cell("已完成", bold=True, color=MINT),
        ],
        [
            cell("可复用任务卡片"),
            cell("任务流任务与独立任务共用 TaskCard 组件和同一份任务数据；展示负责人、状态、进度条、2/3 计数、检查点列表。"),
            cell("已完成", bold=True, color=MINT),
        ],
        [
            cell("检查点与文件"),
            cell("勾选/取消、必选标记、新增/删除；真实文件选择，仅保存元数据，文件名与「未上传/已上传」状态独立于勾选状态。"),
            cell("已完成", bold=True, color=MINT),
        ],
        [
            cell("进度统计"),
            cell("任务按必选检查点计算；项目汇总任务与检查点；无检查点任务不因 0/0 自动完成，提供手动完成兜底。"),
            cell("已完成", bold=True, color=MINT),
        ],
        [
            cell("任务流依赖"),
            cell("dependencies 维护前置关系；A→B→C 自动解锁；锁定任务操作被 Store 与 UI 双重限制；回退不删除进度与文件。"),
            cell("已完成", bold=True, color=MINT),
        ],
        [
            cell("持久化与异常"),
            cell("LocalStorage 保存全量规范化状态；刷新恢复；写入失败横幅提示、重试保存与 JSON 备份导出。"),
            cell("已完成", bold=True, color=MINT),
        ],
        [
            cell("在线工单（附加题 B）"),
            cell("JSON 块正文、taskRef 引用真实任务、勾选双向同步；工单内可新建任务/项目并同步到项目列表。"),
            cell("已完成", bold=True, color=MINT),
        ],
    ]
    story.append(table(rows, [104, CONTENT_W - 104 - 56, 56]))
    story.append(Spacer(1, 6))

    # ---------------- 02 选型 ----------------
    story.append(h1("02", "技术选型与原因"))
    story.append(
        Paragraph(
            "运行时依赖只有 React 与 ReactDOM，没有引入 UI 组件库，目的是把注意力放在信息架构、交互反馈与状态一致性上，"
            "同时让构建体积、启动速度与录屏演示都保持可控。",
            S["body"],
        )
    )
    rows = [
        [head_cell("层面"), head_cell("选择"), head_cell("原因与取舍")],
        [
            cell("框架", bold=True),
            cell("React 18 + TypeScript 5"),
            cell("任务卡片、进度条、检查点行需要高频复用；TypeScript 把 Project/Task/Checkpoint/TaskFlow/Ticket 的关系变成编译期约束。"),
        ],
        [
            cell("构建", bold=True),
            cell("Vite 6"),
            cell("冷启动与热更新快，配置少；生产构建直接输出静态文件，便于评审本地运行与部署。"),
        ],
        [
            cell("状态", bold=True),
            cell("useSyncExternalStore + 单例 Store"),
            cell("项目页与工单抽屉订阅同一快照；动作集中在 Store，避免两套状态。相比 Redux，依赖更少、路径更短。"),
        ],
        [
            cell("持久化", bold=True),
            cell("LocalStorage"),
            cell("考核允许 Mock 方案；同步写入便于演示「刷新恢复」。写入失败可捕获异常并给出恢复路径。"),
        ],
        [
            cell("样式", bold=True),
            cell("原生 CSS 设计令牌"),
            cell("无 UI 库锁定，信息密度与响应式完全可控；通过 CSS 变量统一颜色、圆角、阴影与动效节奏。"),
        ],
    ]
    story.append(table(rows, [48, 130, CONTENT_W - 178]))
    story.append(
        Paragraph(
            "<b>为什么不用现成表格/看板组件：</b>本题的核心不是表格功能，而是任务、检查点、任务流和工单之间的对象关联。"
            "自建组件可以把「锁定拦截」「上传状态与勾选状态分离」「工单复用同一卡片」做进同一条渲染路径，减少适配成本。",
            S["body"],
        )
    )

    # ---------------- 03 数据关系 ----------------
    story.append(PageBreak())
    story.append(h1("03", "四种业务对象与数据关系"))
    story.append(
        Paragraph(
            "数据层采用按 id 规范化的扁平结构：Project 保存 taskIds / flowIds / ticketId；Task 保存 checkpointIds；"
            "TaskFlow 只保存有序 taskIds 与 dependencies；Ticket 的 taskRef 块只保存 taskId。"
            "因此任务流与工单都不会复制一套任务或检查点，任何修改只发生在一个实体上。",
            S["body"],
        )
    )
    story.append(ERDiagram())
    story.append(caption("图 1　四类业务对象关系：实线为归属/包含，虚线为引用；项目是任务与工单的顶层容器。"))
    story.append(Spacer(1, 2))

    rows = [
        [head_cell("对象"), head_cell("关键字段"), head_cell("关系"), head_cell("设计要点")],
        [
            cell("Project 项目", bold=True),
            cell("code / name / owner / status / createdAt / taskIds / flowIds / ticketId"),
            cell("1:N 任务、1:N 任务流、1:1 工单"),
            cell("项目概览聚合进度；工单入口常驻项目卡。"),
        ],
        [
            cell("Task 任务", bold=True),
            cell("id / projectId / seq / title / owner / manualDone / checkpointIds"),
            cell("N:1 项目；1:N 检查点；可被任务流引用"),
            cell("任务流任务与独立任务使用同一实体、同一卡片；manualDone 只服务无检查点兜底。"),
        ],
        [
            cell("Checkpoint 检查点", bold=True),
            cell("taskId / title / required / done / file"),
            cell("N:1 任务"),
            cell("done 与 file 完全独立；file 只保存名称/大小/类型/时间元数据。"),
        ],
        [
            cell("TaskFlow 任务流", bold=True),
            cell("projectId / taskIds / dependencies"),
            cell("1:N 有序任务引用；dependencies 定义前置"),
            cell("不复制任务数据；解锁状态由依赖实时计算，不写死 A→B。"),
        ],
        [
            cell("Ticket 工单", bold=True),
            cell("projectId / blocks: text | taskRef / updatedAt"),
            cell("1:N 内容块；taskRef 引用 Task"),
            cell("正文 JSON 化存储；引用块渲染时读取同一任务视图。"),
        ],
    ]
    story.append(KeepTogether([table(rows, [92, 148, 106, CONTENT_W - 346], pad=4)]))

    story.append(Spacer(1, 7))
    story.append(Paragraph("规范化状态片段（实际 LocalStorage 结构）：", S["h2"]))
    story.append(
        KeepTogether(
            [
                Preformatted(
                    """projects:  { "p-demo": { code: "RD-DEMO-001", taskIds: [...], flowIds: ["flow-01"], ticketId: "ticket-demo" } }
tasks:      { "t-a": { projectId: "p-demo", seq: "A", checkpointIds: ["cp-a1","cp-a2","cp-a3"] } }
checkpoints:{ "cp-a1": { taskId: "t-a", title: "功能模块划分", required: true, done: true, file: null } }
flows:      { "flow-01": { taskIds: ["t-a","t-b","t-c"], dependencies: { "t-b": ["t-a"], "t-c": ["t-b"] } } }
tickets:    { "ticket-demo": { blocks: [{ type: "text", text: "..." }, { type: "taskRef", taskId: "t-a" }] } }""",
                    S["code"],
                )
            ]
        )
    )

    # ---------------- 04 依赖 ----------------
    story.append(h1("04", "任务流依赖与状态设计"))
    story.append(
        Paragraph(
            "依赖不是「A 完成才允许 B」的专用 if。任务流在数据中以 dependencies 明确声明每个任务的前置任务集合，"
            "渲染前由纯函数 computeProjectView 计算锁定状态；修改依赖只需改数据，不需要改业务判断。",
            S["body"],
        )
    )
    story.append(
        KeepTogether(
            [
                Preformatted(
                    """dependencies: { "t-a": [], "t-b": ["t-a"], "t-c": ["t-b"] }

locked(task) = 存在前置 p，满足 (!completed(p) || locked(p))
completed(task) = requiredTotal > 0 ? requiredDone === requiredTotal : manualDone

A 取消完成 → visit(B) 发现 A 未完成 → B 锁定
                → visit(C) 发现 B 自身被锁定 → C 锁定（锁定向下游传递）""",
                    S["code"],
                )
            ]
        )
    )
    story.append(
        Paragraph(
            "取消上游完成状态时，下游任务只重算「可开始」状态，已有检查点进度与上传记录原样保留；"
            "重新完成上游后，下游自动恢复。所有勾选、上传、新增/删除检查点动作都会先经过 Store 的锁定校验，"
            "锁定任务即使通过键盘触发也会返回可读错误，而不是静默失败。",
            S["body"],
        )
    )
    rows = [
        [head_cell("场景"), head_cell("系统结果"), head_cell("数据保留")],
        [cell("完成 A 的最后一个必选检查点"), cell("A 变为 3/3 已完成，B 解锁，项目汇总同步"), cell("A 的勾选与附件记录保留")],
        [cell("完成 B 的全部必选检查点"), cell("B 变为已完成，C 解锁；D 不受影响"), cell("B 的进度与文件保留")],
        [cell("取消 A 的完成状态"), cell("B、C 重新锁定；项目任务/检查点进度回退"), cell("B、C 原有进度与文件不删除")],
        [cell("点击锁定任务的检查点/上传"), cell("Store 拒绝并返回「需先完成任务 A」"), cell("无任何写入")],
    ]
    story.append(KeepTogether([table(rows, [150, 236, CONTENT_W - 386], pad=4)]))
    story.append(
        Paragraph(
            "<b>0/0 处理：</b>无检查点任务的 requiredTotal 为 0，不会被判定为已完成；界面显示「无检查点」，"
            "并提供显式的「手动标记完成」开关。这样既不会误报完成，也不会让空任务在任务流中永远阻塞。",
            S["body"],
        )
    )
    rows = [
        [head_cell("任务"), head_cell("初始状态"), head_cell("完成 A 后"), head_cell("再取消 A 后")],
        [cell("A"), cell("2/3 进行中"), cell("3/3 已完成"), cell("2/3 进行中")],
        [cell("B"), cell("待解锁 0/3"), cell("可开始 0/3"), cell("待解锁 0/3，进度保留")],
        [cell("C"), cell("待解锁 0/3"), cell("待解锁（需 B）"), cell("待解锁 0/3")],
        [cell("D 独立"), cell("1/2 进行中"), cell("1/2 进行中"), cell("1/2 进行中")],
    ]
    story.append(KeepTogether([table(rows, [62, 128, 138, CONTENT_W - 328], pad=4)]))
    story.append(
        Paragraph(
            "<b>为什么放在同一视图：</b>管理者要判断的不是单个任务，而是「哪个任务卡住了项目」。"
            "把任务流与独立任务拆成两个页面会丢失依赖上下文；同屏呈现后，锁定、解锁与项目汇总的变化可以在一次操作中同时被看到。",
            S["body"],
        )
    )

    # ---------------- 05 界面 ----------------
    story.append(h1("05", "项目界面的交互思路"))
    story.append(
        Paragraph(
            "页面层级只有一层：项目列表 → 展开项目工作区。项目卡收起时承担「快速 Review」职责，"
            "展示编号、负责人、状态、创建日期、工单入口和两类进度；展开后在同一卡片内完成任务流浏览与所有操作，"
            "不跳详情页、不打开新路由。",
            S["body"],
        )
    )
    story.append(Paragraph("关键交互决策", S["h2"]))
    story.extend(
        bullets(
            [
                "<b>进度可解释：</b>任务卡展示「必选检查点完成数 / 必选总数」，项目卡同时给出任务完成与检查点完成两个口径，并标注「仅统计必选检查点」。",
                "<b>任务卡片复用：</b>任务流与独立任务渲染同一个 TaskCard，仅通过布局区分；不存在两套组件或两套数据。",
                "<b>锁定可理解：</b>锁定任务不仅有灰色视觉，还显示锁定横幅「需先完成任务 A」；点击任意检查点或上传会得到同样的提示。",
                "<b>上传与勾选分离：</b>上传按钮是真实 file input，上传完成只改变附件状态；勾选检查点不会自动产生附件，附件也不会自动完成检查点。",
                "<b>就地新增：</b>新增检查点在任务卡内完成，支持必选/选填；新增后进度条、2/3 计数与项目汇总即时重算。",
                "<b>空态可行动：</b>空项目、空任务、空检查点都有明确说明与下一步入口，避免 0/0 被误解为完成。",
            ]
        )
    )
    story.append(image(SHOT_MAIN, 380))
    story.append(caption("图 2　单页工作空间：项目指标、任务流 A→B→C、独立任务 D 与检查点操作在同一屏完成。"))

    story.append(Spacer(1, 4))
    pair = Table(
        [
            [image(SHOT_UNLOCKED, 280), image(SHOT_MOBILE, 100)],
            [
                caption("图 3　勾选 A 的最后一个检查点：A 100%，B 解锁，项目进度 1/4、4/11。"),
                caption("图 4　390px 移动端：任务流纵向排列，无横向溢出。"),
            ],
        ],
        colWidths=[CONTENT_W - 120, 120],
    )
    pair.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("ALIGN", (0, 0), (0, 0), "CENTER"),
                ("ALIGN", (1, 0), (1, 0), "CENTER"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ]
        )
    )
    story.append(KeepTogether([pair]))

    # ---------------- 06 持久化 ----------------
    story.append(
        KeepTogether(
            [
                h1("06", "数据持久化与异常处理"),
                Paragraph(
                    "所有写操作走同一条链路：动作 → 锁定/参数校验 → 生成不可变的新状态 → 写入 LocalStorage → 更新保存状态。"
                    "持久化键为 <font name='CJK-Mono' size='8'>robify.erp.state.v1</font>，保存的是全量规范化快照，"
                    "刷新后 hydrate 回同一结构，因此任务、检查点、附件元数据、工单正文与任务引用都能恢复。",
                    S["body"],
                ),
            ]
        )
    )
    rows = [
        [head_cell("异常场景"), head_cell("处理方式"), head_cell("用户可见反馈")],
        [cell("写入失败 / 容量不足"), cell("捕获异常，不更新为成功状态；保留内存修改"), cell("顶部红色横幅「数据尚未保存」+ 重试保存 + 导出 JSON 备份")],
        [cell("本地数据损坏或版本不符"), cell("校验 version 与核心字段，回退到演示数据"), cell("顶部提示「已重置为演示数据」")],
        [cell("刷新 / 重新打开"), cell("读取快照并恢复实体与派生状态"), cell("检查点、文件名、工单内容保持一致")],
        [cell("空任务 / 空检查点"), cell("requiredTotal=0 不判完成；提供手动完成或新增入口"), cell("卡片显示「无检查点」，附操作引导")],
    ]
    story.append(KeepTogether([table(rows, [104, 206, CONTENT_W - 310], pad=4)]))
    story.append(
        Paragraph(
            "<b>边界说明：</b>文件上传为模拟实现，仅持久化文件名、大小、类型与上传时间，不保存文件内容；"
            "刷新后可以恢复「已上传 + 文件名」，但不能重新打开原文件。这是考题允许的 Mock 范围。",
            S["body"],
        )
    )

    # ---------------- 07 附加题 ----------------
    story.append(h1("07", "附加题：在线工单与任务同步"))
    story.append(
        Paragraph(
            "工单不做成第二套任务系统：正文以 JSON 块存储，任务卡片只保存真实 taskId。"
            "工单抽屉与项目页订阅同一个 Store，渲染时都从同一份 tasks / checkpoints 读取，因此天然不存在「两套状态」。",
            S["body"],
        )
    )
    story.append(image(SHOT_TICKET, 360))
    story.append(caption("图 5　在线工单：段落 + ERP 任务引用卡片；卡片内检查点与项目页共用同一状态。"))
    story.append(
        KeepTogether(
            [
                Paragraph("工单数据结构", S["h2"]),
                Preformatted(
                    """ticket: {
  projectId: "p-demo",
  blocks: [
    { id: "b1", type: "text",    text: "本周目标：完成字段确认……" },
    { id: "b2", type: "taskRef", taskId: "t-a" },
    { id: "b3", type: "text",    text: "确认后由任务 A 解锁 B / C。" }
  ],
  updatedAt: "2026-11-25T17:10:00+08:00"
}""",
                    S["code"],
                ),
            ]
        )
    )
    story.extend(
        bullets(
            [
                "<b>正文存储：</b>块数组序列化进同一份 LocalStorage 快照，text 块保存纯文本，taskRef 块只保存 taskId；保存/重载不需要额外的关联表。",
                "<b>任务引用：</b>插入任务卡片时写入 taskId，不复制标题、检查点或进度；渲染时通过 projectView.taskMap[taskId] 取实时视图。",
                "<b>双向同步：</b>工单内勾选检查点 → Store 更新 checkpoint.done → 项目页与工单同时重渲染；反向在项目页修改也立即反映到工单。",
                "<b>新建任务：</b>工单内创建任务 → 写入项目 taskIds → 自动插入 taskRef → 关闭工单后任务出现在独立任务区。",
                "<b>新建项目：</b>工单内创建项目 → 写入 projects → 项目列表即时新增，并切换抽屉到新项目工单。",
            ]
        )
    )

    story.append(
        KeepTogether(
            [
                Paragraph("并发更新与一致性", S["h2"]),
                Paragraph(
                    "本题为单浏览器演示，当前实现通过「单一 Store + 单一快照 + 派生状态」消除双写："
                    "工单不维护任务副本，所有动作串行进入 Store，写入后统一广播订阅者。"
                    "如果扩展到多人协作，建议在 Task/Checkpoint 上增加 revision，服务端用乐观锁或 CRDT 合并；"
                    "前端以 SSE/WebSocket 接收增量，并按 revision 拒绝过期写入；跨标签页用 BroadcastChannel 同步。"
                    "这些属于生产化扩展，本次未实现。",
                    S["body"],
                ),
            ]
        )
    )

    # ---------------- 08 完成度 ----------------
    story.append(h1("08", "已完成与未完成功能"))
    rows = [
        [head_cell("已完成"), head_cell("验收点")],
        [cell("项目列表与展开式概览"), cell("编号、名称、负责人、状态、日期、工单入口、双进度；任务流与独立任务同视图")],
        [cell("任务卡片与检查点"), cell("复用组件；勾选/新增/删除；必选标记；2/3 与进度条实时联动")],
        [cell("文件选择与上传状态"), cell("真实 file input；文件名/大小/已上传；与勾选状态独立；刷新恢复")],
        [cell("任务流依赖"), cell("dependencies 驱动；A→B→C 解锁；锁定操作拦截；回退保留进度与文件")],
        [cell("进度统计"), cell("任务/项目双口径；0/0 不自动完成；手动完成兜底")],
        [cell("持久化与异常"), cell("LocalStorage；刷新恢复；写入失败提示、重试、导出备份")],
        [cell("附加题 A 方案"), cell("块存储、taskId 引用、同步与冲突策略说明（即本文第 7 节）")],
        [cell("附加题 B 交互"), cell("插入已有任务、工单内勾选同步、新建任务、新建项目")],
        [cell("扩展：搜索与筛选"), cell("按编号/名称/负责人/任务搜索；按状态筛选；重置演示数据")],
    ]
    story.append(table(rows, [150, CONTENT_W - 150], pad=4))

    story.append(Paragraph("未完成与主动取舍", S["h2"]))
    rows = [
        [head_cell("功能"), head_cell("状态"), head_cell("原因 / 说明")],
        [cell("真实文件上传 / NAS"), cell("未实现"), cell("考题允许 Mock；仅保存元数据，避免引入后端与存储服务。")],
        [cell("Notion 式富文本编辑器"), cell("未实现"), cell("使用「文本块 + 任务引用块」验证对象关联；完整编辑器不是核心验收点。")],
        [cell("任务流拖拽排序 / 编辑依赖"), cell("未实现"), cell("依赖由数据结构维护，界面只读；优先保证解锁与回退闭环。")],
        [cell("多人实时协作 / 冲突合并"), cell("未实现"), cell("单机演示；PDF 中给出 revision + 乐观锁 + BroadcastChannel 的生产化方案。")],
        [cell("文件预览 / 缩略图"), cell("未实现"), cell("只保存元数据，不读取文件内容。")],
        [cell("自动化组件测试"), cell("未实现"), cell("时间优先投入功能闭环与录屏；核心进度/依赖逻辑已抽成纯函数，便于补测。")],
    ]
    story.append(table(rows, [128, 48, CONTENT_W - 176], pad=4))
    story.append(
        Paragraph(
            "<b>已知限制：</b>数据仅存在当前浏览器；清理站点数据会丢失；不支持多标签页并发写入合并；"
            "文件记录刷新后可恢复但不能重新打开原文件。以上限制不影响本考题要求的功能闭环。",
            S["body"],
        )
    )

    # ---------------- 09 运行 ----------------
    story.append(PageBreak())
    story.append(h1("09", "运行方式与演示路径"))
    story.append(
        Preformatted(
            """npm install
npm run dev        # http://localhost:5173
npm run build      # TypeScript 类型检查 + 生产构建""",
            S["code"],
        )
    )
    story.append(
        Paragraph(
            f'源码仓库：<link href="{REPO}" color="#3a4dd1">{REPO}</link>　'
            "README 包含目录结构、数据模型、依赖项与已知限制。",
            S["body"],
        )
    )
    story.append(Paragraph("录屏建议路径（与考题步骤一致）", S["h2"]))
    numbered = [
        "打开 RD-DEMO-001，直接看到项目概览、任务流 A→B→C 与独立任务 D。",
        "展开任务 A，观察 2/3、B/C 待解锁、D 可操作。",
        "勾选 A 的最后一个检查点：A 3/3、B 解锁、项目汇总变为 1/4 与 4/11。",
        "操作 B 的三个检查点：B 3/3、C 解锁；独立任务 D 不受影响。",
        "对检查点上传本地文件，展示文件名与「已上传」；刷新页面验证记录仍在。",
        "新增一个检查点，验证进度重算与刷新后的保存状态。",
        "打开项目工单，插入任务卡片并勾选检查点，关闭后验证项目页同步。",
        "工单内新建任务 / 新建项目，验证项目列表与任务列表同步。",
    ]
    for i, item in enumerate(numbered, 1):
        story.append(Paragraph(f"<b>{i:02d}</b>&nbsp;&nbsp;{item}", S["body_tight"]))

    story.append(Paragraph("验证记录", S["h2"]))
    rows = [
        [head_cell("验证项"), head_cell("结果"), head_cell("证据")],
        [cell("类型检查 + 生产构建"), cell("通过", color=MINT, bold=True), cell("npm run build 无类型错误，dist 产物正常生成")],
        [cell("任务流解锁 / 回退"), cell("通过", color=MINT, bold=True), cell("A 完成→B 解锁；B 完成→C 解锁；取消 B→C 回退且保留 1/3")],
        [cell("文件选择与刷新恢复"), cell("通过", color=MINT, bold=True), cell("上传 README.md，刷新后文件名与「已上传」保留")],
        [cell("工单双向同步"), cell("通过", color=MINT, bold=True), cell("工单勾选 D → 项目页 D 变为 2/2；关闭重开一致")],
        [cell("工单新建任务 / 项目"), cell("通过", color=MINT, bold=True), cell("新任务出现在独立任务区；新项目出现在项目列表")],
        [cell("移动端 390px"), cell("通过", color=MINT, bold=True), cell("scrollWidth = 390，无横向溢出")],
    ]
    story.append(table(rows, [148, 48, CONTENT_W - 196], pad=4))

    story.append(Paragraph("提交物清单", S["h2"]))
    rows = [
        [head_cell("提交物"), head_cell("内容"), head_cell("状态")],
        [
            cell("技术方案 PDF", bold=True),
            cell("本文件：技术选型、四类对象关系、任务流依赖、界面交互、持久化、附加题方案与完成度说明。"),
            cell("已完成", bold=True, color=MINT),
        ],
        [
            cell("功能展示录屏", bold=True),
            cell("按上方路径真实运行录制 3–6 分钟，覆盖项目展开、解锁、检查点、上传、刷新恢复与工单同步。"),
            cell("待录制", bold=True, color=AMBER),
        ],
        [
            cell("项目源代码", bold=True),
            cell(
                f'<link href="{REPO}" color="#3a4dd1">{REPO}</link>，README 含安装运行、目录结构、依赖项与已知限制。'
            ),
            cell("已完成", bold=True, color=MINT),
        ],
    ]
    story.append(table(rows, [88, CONTENT_W - 150, 62], pad=5))
    story.append(Spacer(1, 6))
    story.append(
        Paragraph(
            "说明：演示数据均为虚构，不包含真实客户、研发参数、生产源码或 NAS 权限；"
            "文件上传仅保存元数据，不涉及真实文件内容。",
            S["small"],
        )
    )

    doc.build(story, onFirstPage=on_page, onLaterPages=on_page)
    print("PDF written:", OUT)


if __name__ == "__main__":
    build()
