# ROBIFY ERP · AGV 导航项目工作台

一个面向 AGV 导航研发场景的 ERP 工作台原型。基于虚构的 AGV 导航前端研发项目，实现「项目概览 → 任务流 → 检查点 → 附件」的 ERP 工作台，并完成 **附加题 A（在线工单技术方案）** 与 **附加题 B（可交互工单）**，项目页与工单双向状态同步。

## 完成情况

| 模块 | 状态 | 说明 |
| --- | --- | --- |
| 基础功能 | 已完成 | 项目列表、任务流、检查点、文件上传、进度统计、持久化与异常处理 |
| 附加题 A | 已完成 | 在线工单技术方案：JSON 块存储、`taskRef` 引用、保存/重载、同步与冲突策略（PDF 第 6–7 页） |
| 附加题 B | 已完成 | 在线工单交互：插入任务卡片、双向勾选同步、工单内新建任务/项目 |

## 快速开始

```bash
npm install
npm run dev      # http://localhost:5173
```

生产构建与预览：

```bash
npm run build    # 类型检查 + 产物输出到 dist/
npm run preview
```

环境要求：Node.js 18+。无需后端服务、数据库或任何密钥。

## 技术栈

| 层 | 选择 | 原因 |
| --- | --- | --- |
| 框架 | React 18 + TypeScript 5 | 组件复用、类型约束任务/检查点/任务流关系 |
| 构建 | Vite 6 | 启动快、零配置、产物轻 |
| 状态 | `useSyncExternalStore` + 单例 Store | 项目页与工单共用同一状态源，避免两份状态 |
| 持久化 | LocalStorage（同步写入 + 失败兜底） | 刷新恢复；无后端依赖，符合演示范围的 Mock 方案 |
| 样式 | 原生 CSS 设计令牌 | 无 UI 库依赖，方便控制信息密度与响应式 |

运行时依赖只有 `react`、`react-dom`，其余均为开发构建依赖。

## 功能

### 必做

- **项目列表与展开式概览**：项目编号、名称、负责人、状态、创建日期、工单入口、任务完成度、必选检查点完成度；展开后同一视图内呈现任务流与独立任务。
- **可复用任务卡片**：任务流任务与独立任务共用 `TaskCard` 组件和同一份任务数据；展示负责人、状态、进度条、`2/3` 计数与检查点列表。
- **检查点**：勾选 / 取消勾选即时联动任务与项目进度；支持新增检查点、设置必选、删除；真实 `<input type="file">` 选择本地文件，仅保存文件元数据并展示文件名与上传状态。上传状态与勾选状态完全独立。
- **进度口径**：
  - 任务进度 = 已完成必选检查点 / 必选检查点总数；
  - 项目检查点进度 = 项目内必选检查点完成数 / 项目必选检查点总数；
  - 项目任务进度 = 已完成任务数 / 项目任务总数（含任务流与独立任务）。
- **0/0 处理**：无检查点任务不会自动完成；明确提示「无检查点」，并提供「手动标记完成」兜底，避免 `0/0` 误判。
- **任务流依赖**：`A → B → C`，依赖关系保存在 `flow.dependencies`（`taskId -> 前置 taskId[]`），不是写死的顺序判断；A 完成后 B 解锁，B 完成后 C 解锁；D 为独立任务，始终可操作。
- **锁定不是颜色**：锁定任务的勾选、上传、新增/删除检查点均被 Store 与 UI 双重拦截，并给出「需先完成任务 A」的可读提示。
- **依赖回退**：取消 A 的完成状态后，B、C 重新计算为锁定，已有检查点进度与文件记录**不删除**；重新完成 A 后恢复。
- **持久化与异常**：所有修改写入 LocalStorage；刷新后检查点、附件文件名/状态、工单正文全部恢复。写入失败时顶部横幅提示「数据尚未保存」，提供「重试保存」与「导出 JSON 备份」，不会显示虚假成功。
- **空数据**：空项目、空任务、空检查点、新增条目的关系均有对应空态与约束。

### 附加题 A：在线工单技术方案

- **块化存储**：工单正文由 `TextBlock` 与 `TaskRefBlock` 组成，整体序列化为 JSON 写入同一份 LocalStorage 快照。
- **引用而非复制**：`TaskRefBlock` 只保存 `taskId`，渲染时从 `project.view.taskMap` 实时取值，不复制标题、进度或检查点。
- **保存与重载**：工单随 `robify.erp.state.v1` 全量恢复，刷新后正文、引用关系、项目归属均保持一致。
- **同步与一致性**：工单与项目页共用单一 Store；勾选直接更新 `checkpoint.done`，双方同时重渲染，不存在第二套状态。
- **冲突规避**：单 Store + 单写队列 + 派生状态；多人扩展建议为 `Task / Checkpoint` 增加 `revision`，配合服务端乐观锁或 CRDT，跨标签页使用 `BroadcastChannel`。

完整的数据结构、ER 关系与并发推演见 [《技术方案 PDF》](docs/ROBIFY-技术方案.pdf) 第 6–7 页。

### 附加题 B：在线工单交互

- 工单正文以 **JSON 块**（`text` / `taskRef`）存储，任务卡片只保存 `taskId` 引用，不复制任务或检查点数据。
- 从工单插入已有任务卡片；卡片内勾选检查点与项目页共用同一 Store，双向即时同步。
- 工单内新任务会加入所属项目任务列表并自动插入引用卡片。
- 工单内可新建项目，创建后立即出现在项目列表并切换到新项目工单。
- 工单正文、任务引用、项目归属均持久化，刷新后完整恢复。

## 目录结构

```
.
├─ index.html
├─ package.json
├─ tsconfig.json
├─ vite.config.ts
├─ src
│  ├─ main.tsx                 # 入口，挂载 ToastProvider
│  ├─ App.tsx                  # 页面框架、项目列表、KPI、新建/重置
│  ├─ types.ts                 # Project / Task / Checkpoint / TaskFlow / Ticket
│  ├─ data
│  │  └─ seed.ts               # 演示初始数据（A/B/C/D + 任务流 + 工单）
│  ├─ store
│  │  └─ erpStore.ts           # 单例 Store：动作、校验、持久化、结果返回
│  ├─ lib
│  │  ├─ progress.ts           # 进度统计 + 依赖锁定计算（纯函数）
│  │  ├─ storage.ts            # LocalStorage 读写与损坏恢复
│  │  └─ utils.ts              # ID / 日期 / 文件大小
│  ├─ components
│  │  ├─ ProjectCard.tsx       # 项目卡、任务流/独立任务、新建任务
│  │  ├─ FlowLane.tsx          # A → B → C 任务流布局与解锁连线
│  │  ├─ TaskCard.tsx          # 任务卡片（项目页 / 工单复用）
│  │  ├─ CheckpointRow.tsx     # 勾选、文件上传、必选标签、删除
│  │  ├─ TicketDrawer.tsx      # 在线工单抽屉（附加题 B）
│  │  ├─ ui.tsx                # Toast / Modal / 进度条 / Ring / 字段
│  │  └─ Icon.tsx              # 内联 SVG 图标
│  └─ styles
│     ├─ base.css              # 设计令牌与主界面
│     └─ extra.css             # 工单抽屉、弹层、响应式
├─ scripts
│  ├─ build_tech_pdf.py        # 技术方案 PDF 生成脚本
│  └─ pdf_theme.py             # PDF 主题、表格与 ER 图组件
└─ docs
   └─ ROBIFY-技术方案.pdf      # 提交材料：技术方案说明
```

## 数据模型

```ts
Project   { id, code, name, owner, status, createdAt, taskIds[], flowIds[], ticketId }
Task      { id, projectId, seq, title, owner, manualDone, checkpointIds[], createdAt }
Checkpoint{ id, taskId, title, required, done, file: FileMeta | null, createdAt }
TaskFlow  { id, projectId, name, taskIds[], dependencies: Record<taskId, taskId[]> }
Ticket    { id, projectId, title, blocks: (TextBlock | TaskRefBlock)[], updatedAt }
```

- 所有实体按 `id` 规范化存储，`Task` 只保存 `checkpointIds`，任务流只保存 `taskIds` 与依赖，不复制任务对象。
- 任务的 `status / 进度 / 锁定` 均为派生态，由 `lib/progress.ts` 计算，不落库，避免状态不一致。
- 工单任务引用同样只保存 `taskId`，渲染时从同一 Store 读取，因此不存在第二套状态。

## 已知限制

- 文件上传为**模拟上传**：只保存文件名、大小、类型与时间，刷新后无法重新打开原文件内容（演示范围允许）。
- 持久化使用 LocalStorage，容量受浏览器限制；写入失败会提示并可导出 JSON 备份，但不会自动降级到 IndexedDB。
- 未实现多人实时协作与冲突合并，当前为单浏览器本地状态；工单与项目页因共用同一个 Store 而不存在双写冲突。
- 未实现任务流拖拽排序、任务筛选、文件预览、自动化组件测试；这些属于可选扩展。
- 无后端、无鉴权，仅用于项目演示，所有数据均为虚构。
