# AGENT_README — 本目录工作规范（必读）

> **任何 agent 在本目录（`D:\data expand\`）启动新对话时，必须先完整阅读本文档，再开始任何工作。**

---

## 1. 本目录是什么

这是"开放多轮对话数据集扩充"项目的工作目录。工作是**远程**完成的——通过 SSH 连接到服务器，在服务器上跑脚本、处理数据；本地只做编排、审阅和存档。

**项目核心产物**：扩充后的对话数据集（存放在服务器 `~/zw_open_dialogue_data_expand/`）。

---

## 2. 服务器连接方式

agent 对服务器的所有操作都通过 SSH 完成。连接信息如下：

| 项 | 值 |
|---|---|
| **主机** | `10.6.51.218` |
| **账号** | `zhangdixuan` |
| **认证方式** | SSH 密钥（非交互免密）|
| **私钥路径（本地）** | `D:\data expand\id_218_ed25519` |
| **工作目录（服务器）** | `/home/zhangdixuan/zw_open_dialogue_data_expand/` |

### SSH 命令模板

**执行远程命令**（单条）：
```bash
ssh -i "D:\data expand\id_218_ed25519" -o StrictHostKeyChecking=no -o PreferredAuthentications=publickey -o IdentitiesOnly=yes zhangdixuan@10.6.51.218 "远程命令"
```

**上传文件到服务器**：
```bash
scp -i "D:\data expand\id_218_ed25519" -o StrictHostKeyChecking=no "本地文件" zhangdixuan@10.6.51.218:/远程路径/
```

**从服务器下载文件**：
```bash
scp -i "D:\data expand\id_218_ed25519" -o StrictHostKeyChecking=no zhangdixuan@10.6.51.218:/远程文件 "本地路径"
```

### 服务器上的关键资源

| 资源 | 位置 |
|---|---|
| 现网开放对话数据（3000条，已扩充）| `~/benchmark_v6/open_dialogue/benchmark_v6_open_dialogue_3000.jsonl` |
| 现网双阶段MCQ数据（3476条，多模态）| `~/benchmark_v6/dual_stage_mcq/benchmark_v6_dual_mcq.jsonl` |
| 原始生成管线脚本 | `~/benchmark_v4_api/open_dialogue/scripts/` |
| 本地 DeepSeek 模型服务 | `127.0.0.1:30000`（OpenAI 兼容 API）|
| 生成用模型 | `deepseek-v4-flash` |

### 模型对比评测服务器（2026-08-31 新增）

> **敏感信息：本节含用户明确要求记录的登录密码，禁止外传或复制到公开产物。**

| 项 | 值 |
|---|---|
| **主机** | `10.6.51.128` |
| **账号** | `guofeng` |
| **密码** | `gf123` |
| **评测资产目录** | `/home/guofeng/benchmark_v9_test` |
| **用途** | 模型盘点与模型对比评测；正式评测前先只读核查资产、端点与邻近服务器可用模型 |

### GLM / DeepSeek 统一 API 网关（2026-09-03 新增）

> **敏感信息：仅供本项目内部评测调用，禁止复制到报告、代码仓库、日志或公开产物。**

| 项 | 值 |
|---|---|
| **门户/API 主站** | `https://api.davenger.top/` |
| **Username** | `ljx` |
| **Password** | `ljx123456` |
| **用途** | 通过统一网关调用固定开放咨询 Judge：`glm-5.3-flash` / `deepseek-v4-flash` |

网页登录凭据不等于 OpenAI API key。2026-09-03 16:45 已只读确认 API Base 为 `https://api.davenger.top/v1`、账户已有激活令牌 `ex1`；另以极小请求确认两个 Judge 的 chat 调用均成功。运行时使用 `ref/model_comparison_supplement_handoff/gateway_auth.py` 登录并在内存中读取现有令牌；令牌不得写入普通 Markdown、提交到仓库或打印到日志。若需要新建或重置令牌，属于持久访问凭据变更，必须先征得用户确认。

管理员已知的 OpenAI 兼容模型端点（API key 均可填 `EMPTY`）：

| 模型 | base_url | 备注 |
|---|---|---|
| `glm-5.3-flash` | `http://10.6.51.128:18011/v1` | 图像+视频；GLM 请求可用 `extra_body={"reasoning_effort":"low"}` |
| `qwen3.8-27b` | `http://10.6.51.128:18012/v1` | 图像+视频；可用 `extra_body={"chat_template_kwargs":{"enable_thinking":false}}` |
| `qwen/qwen3-32b` | `http://10.6.51.247:8006/v1` | 管理员称独占 card2 |
| `qwen/qwen3-4b` | `http://10.6.51.247:8100/v1` | 副本 1 |
| `qwen/qwen3-4b` | `http://10.6.51.247:8109/v1` | 副本 2 |

2026-09-03 管理员发布了新一轮服务卡；当日 16:18 从本机实测 `/v1/models` 后，新增/更新端点如下。后续 Agent 必须在每次开跑前重新检查，不能把此快照当永久在线承诺：

| 模型 | base_url | 管理员声明模态 | 2026-09-03 16:18 状态 |
|---|---|---|---|
| `lingshu-32b` | `http://10.6.51.128:18013/v1` | 文本+图像 | 在线，ID/ctx=`lingshu-32b`/32768 |
| `hulu-med-32b` | `http://10.6.51.128:18017/v1` | 文本+图像 | 在线，ID/ctx=`hulu-med-32b`/32768 |
| `medgemma-27b-it` | `http://10.6.51.128:18014/v1` | 文本+图像 | 在线，ID/ctx=`medgemma-27b-it`/32768 |
| `qwen2.5-vl-7b` | `http://10.6.51.128:18015/v1` | 文本+图像 | 在线，ID/ctx=`qwen2.5-vl-7b`/32768 |
| `qwen3-omni-30b` | `http://10.6.51.128:18016/v1` | 文本+图像+音频 | 在线，ID/ctx=`qwen3-omni-30b`/32768 |
| `qwen3.8-27b` | `http://10.6.51.128:18012/v1` | 最新卡片称纯文本（思考） | 在线，ID/ctx=`qwen3.8-27b`/131072 |
| `qwen3-32b` | `http://10.6.51.247:18013/v1` | 文本 | 在线，ID/ctx=`qwen3-32b`/32768；与旧 8006 服务分开留证 |

同次检查中 MindLoom `10.6.51.218:18004` 在线；GLM `10.6.51.128:18011` 与 DeepSeek `10.6.51.218:30000` 两个旧内网地址均 connection refused。开放咨询仍使用原固定 GLM+DeepSeek 模型，但现改由上述统一网关调用。因为传输/路由快照变化，九候选须在网关上由两个 Judge 全部统一重评，不能把新分数与旧内网 Judge 分数逐行拼表。续测的完整口径、命令、哈希和停止条件见 `ref/model_comparison_supplement_handoff/HANDOFF.md`。

其他已知线索：评测资产中包含 `Qwen3-Omni-30B-A3B-Instruct` 的本地权重配置和历史调用记录。2026-08-31 已由 `gn11:/etc/hosts` 核实“12号机”是 `gn12 = 10.6.51.218`；自研 `mindloom` 当前在线端点为 `http://10.6.51.218:18004/v1`，请求模型 ID 为 `qwen3-omni-30b-psych`（`/v1/models` owner=`swift`，一次健康检查的响应体 `model` 字段显示底座 `Qwen3-Omni-30B-A3B-Instruct`）。端点状态会变化，正式运行前必须重新请求 `/v1/models`。

2026-08-31 只读盘点还确认：`gn11=10.6.51.128`、`gn12=10.6.51.218`、`gn13=10.6.51.230`、`gn14=10.6.51.247`。gn12 的 `deepseek-v4-flash` 当时也在线于 `http://10.6.51.218:30000/v1`；gn13 没有在线模型 API，但 `/home/guofeng/models/` 有 Qwen2.5-VL、Lingshu、Hulu-Med 等权重。详细证据与“在线服务/本地权重/历史候选”的区分见 `ref/model_comparison_benchmark/model_inventory.md`。

### SSH 使用注意

- 私钥文件 `id_218_ed25519` **绝对不能删除、外传或修改**——它是进服务器的唯一凭证
- 远程命令里的引号、`$`、反斜杠容易被本地 shell 吞掉；复杂脚本建议先 `scp` 上传再用 `python3 /tmp/xxx.py` 运行，**不要在 heredoc 里写复杂 Python**（会踩转义坑）
- 服务器磁盘曾达 91%，操作大文件前先 `df -h ~` 确认空间

---

## 3. 任务管理规范（强制执行）

本目录有三个任务管理文件/目录，agent 在执行任务时**必须严格遵守以下流程**：

### 3.1 任务文件结构

```
D:\data expand\
├── AGENT_README.md          ← 本文档（规范）
├── roadmap.md               ← 任务路线图（所有任务的状态总览）
├── completed_tasks.md       ← 已完成任务总结档案
└── ref/                     ← 每个任务的产物归档目录
    └── <任务名>/            ← 每个任务一个子文件夹
```

### 3.2 任务执行流程（每次任务必做）

**第 1 步：任务开始前**
1. 在 `ref/` 下新建一个以该任务命名的文件夹（命名用英文小写+下划线，如 `ref/multimodal_avec_expansion/`）
2. 在 `roadmap.md` 里登记该任务，并赋予任务一个编号，状态标为 **🟡 进行中**

**第 2 步：任务执行中**
- 该任务的执行脚本、产物、spec、日志等，**都放到第 1 步建的 `ref/<任务名>/` 文件夹里**
- 不要散落在根目录（根目录只放 AGENT_README、roadmap、completed_tasks 和持久性核心文件）

**第 3 步：任务完成后**
1. 在 `completed_tasks.md` 追加该任务的**总结 + 可复用方法论**
2. 在 `roadmap.md` 把该任务状态改为 **✅ 已完成**，并填上完成日期和产物路径

### 3.3 一次性多个任务的处理

如果一次对话里有多个任务：
1. **全部登记到 roadmap.md**——不要只写当前在做的
2. 每个任务按 `3.2` 流程独立执行（各自有自己的 `ref/` 子文件夹）
3. 状态标记规则：

| 状态 | 标记 | 含义 |
|---|---|---|
| 待做 | ⬜ 待做 | 尚未开始 |
| 进行中 | 🟡 进行中 | 正在执行 |
| 已完成 | ✅ 已完成 | 完成且产物已归档 |
| 阻塞 | 🔴 阻塞 | 因依赖/报错/等用户无法推进，需注明阻塞原因 |

### 3.4 roadmap.md 的格式要求

```markdown
## 任务路线图

| 状态 | 任务名 | 开始日期 | 完成日期 | 产物位置 |
|---|---|---|---|---|
| ✅ 已完成 | open_dialogue_3000 | 2026-08-07 | 2026-08-07 | ref/open_dialogue_3000/ |
| 🟡 进行中 | <当前任务> | 2026-08-11 | — | ref/<任务名>/ |
| ⬜ 待做 | <后续任务> | — | — | — |
```

### 3.5 completed_tasks.md 的格式要求

```markdown
## <任务名>（完成日期：YYYY-MM-DD）

### 任务目标
<一两句话说清做了什么>

### 关键产物
- <文件1>：<路径>，<是什么>
- <文件2>：<路径>，<是什么>

### 可复用方法论
<这部分最重要——把本次任务里学到的、可被后续任务复用的经验沉淀下来。比如：>
- <经验1：如"DeepSeek生成选项偏短，需在prompt里加范例锚定+18字硬下限">
- <经验2：如"heredoc里写复杂Python会踩转义坑，复杂脚本用scp上传独立.py">
- <经验3：如"AVEC2017现网已是英文fact_bank→中文问答模式，变体沿用此模式即可">
```

### 3.6 连续多阶段实验的阶段报告制度（强制）

当一个连续任务需要执行多个串行或并行实验时，必须遵守以下规范：

1. 启动前在 `ref/<任务名>/` 内写明阶段编号、依赖关系、串行/并行关系、Go/No-Go 门和预定产物。
2. **每一阶段实验结束后，无论成功、失败、结果不确定、中止或阻塞，都必须先产出一份独立 Markdown 阶段报告**；未完成报告前，不得启动依赖该阶段结果的下一串行实验。
3. 报告存放在 `ref/<任务名>/reports/`，使用带阶段号和版本/时间的文件名；禁止覆盖旧报告、失败 attempt、原始输出、配置或日志。
4. 每份阶段报告必须至少包含：
   - **阶段状态**：阶段编号、开始/结束时间、`PASS / FAIL / INCONCLUSIVE / BLOCKED / ABORTED`；
   - **实验配置**：数据版本与哈希、病例/样本选择、split/seed、模型/端点/检查点、prompt/代码版本、超参数、运行环境与资源；
   - **实验设计**：研究问题、假设、实验臂/对照、盲化、主次指标、统计方法、Go/No-Go 与停止规则；
   - **实验过程**：执行脚本/命令、日志路径、实际运行数、重试、偏离预案之处和完整错误信息；
   - **实验结果及分析**：完成/失败计数、主次指标、置信区间/效应量（如适用）、失败归因、局限和不可支持的结论；
   - **下一步实验**：本阶段决策、下一阶段输入、需先满足的门、串行/并行依赖和待用户决策项。
5. 并行实验必须各自产生阶段报告，不得只写一份模糊总结；待并行分支都冻结后，再额外产出汇总决策报告。
6. 报告不得记录 SSH 密码、API token、私钥内容或其他持久凭据；报告中的 `queued`、进程存在或日志已创建，都不能代替完成性验收。
7. **每个长实验单独设置定时监控，不持续人工轮询**：只有实验已实际启动，并确认运行命令、PID/任务 ID、日志路径、输出目录与恢复点均已落盘后，才为该实验单独创建低频、只读监控；禁止在没有后台实验进程时创建“项目级”“阶段级”空监控，也禁止一个监控笼统代替多个实验。监控必须绑定该次实验的版本、PID/任务 ID、日志、checkpoint 与终态判据；状态无变化时保持安静，仅在完成、失败、异常停滞、资源越界或需要用户决策时通知。监控间隔按预计时长设置，禁止为“看进度”频繁 SSH 查询；该实验到达终态后立即停止并删除对应监控。`queued`、PID 存在或日志增长仍不得替代产物级完成验收与阶段报告。

---

## 4. 已沉淀的关键经验（务必继承）

以下是前序任务踩过的坑、验证过的做法，后续 agent **直接继承，不要重新试错**：

### 4.1 服务器/环境
- SSH 私钥在 `D:\data expand\id_218_ed25519`，免密连接已配通
- DeepSeek 模型服务 `127.0.0.1:30000`，监听 `0.0.0.0`（本机回环最快，本地也能直连 `http://10.6.51.218:30000`）
- 模型 `deepseek-v4-flash`，context 16384 tokens

### 4.2 生成管线
- 复用现网 `~/benchmark_v4_api/open_dialogue/scripts/generate_casewise_mcq_gpt.py` 里的 `make_user_prompt / parse_json / validate / randomize_option_positions` 函数——这些是经过验证的，**不要重写**
- 断点续跑：已成功的 sample_id 不重跑（基于输出目录现存记录）

### 4.3 Prompt 工程（踩坑所得）
- **DeepSeek 生成的选项系统性偏短**（中位 15 字 vs 现网要求 30-45 字），必须在 prompt 里加**范例锚定 + 硬性下限**（中文 ≥18 字，英文 ≥8 词），并配**硬失败校验**
- 用现网真实合格选项当范例，比抽象规则有效得多
- 变体种子指令要放在 prompt **最前面**（高注意力区），现网基础 prompt 在后，反例放最后

### 4.4 数据溯源
- MMPSY 病例的 fact_bank 来自真实访谈录音的 ASR 转写，按句号机械切分（`build_open_dialogue_inputs.py` 的 `fact_bank()` 函数）
- fact_bank 是**确定性切分**，无 LLM 参与——保证事实保真

### 4.5 多模态数据现状
- 多模态数据在 `dual_stage_mcq`（不在 open_dialogue）
- 四个多模态数据集：AVEC2017（有英文转录+中文问答）、CMDC（有 PHQ-9 分数）、EATD（无可用文本）、AVEC2014（德语）
- 多模态扩充 spec 已写好：`spec_multimodal_expansion.md`（仅设计未执行）

### 4.6 避免的坑
- **不要在 ssh heredoc 里写复杂 Python**——引号转义必出错。复杂脚本写成独立 `.py` 文件，scp 上传后 `python3 /tmp/xxx.py` 运行
- 不要动现网 `~/benchmark_v6/` 的任何文件——全程只读，产物写到 `~/zw_open_dialogue_data_expand/`
- 生成大量数据时用**后台运行**（`nohup ... &`），避免 ssh 超时；但不要频繁轮询（sleep 命令会被 5 分钟超时打断），隔足够时间一次性查结果

---

## 5. 文件清单（本目录已有）

| 文件 | 类型 | 说明 |
|---|---|---|
| `AGENT_README.md` | 规范 | 本文档 |
| `roadmap.md` | 任务管理 | 任务路线图 |
| `completed_tasks.md` | 任务管理 | 已完成任务总结 |
| `ref/` | 归档目录 | 每个任务一个子文件夹 |
| `id_218_ed25519` | 密钥 | SSH 私钥（禁删禁传）|
| `spec_open_dialogue_3000.md` | spec | 纯文本对话扩充设计 |
| `spec_multimodal_expansion.md` | spec | 多模态扩充设计（仅文档）|
| `method_description.md` | 方法论 | SVS 受控重路径扩增方法（论文版）|
| `seed_v1_v2_comparison.md` | 方法论 | v1/v2 种子对照表 |
| `sample_pairs_examples.md` | 样例 | 3 对现网 vs 变体对照 |
| `benchmark_v6_open_dialogue_3000.jsonl` | 数据 | 扩充后的 3000 条数据（本地副本）|
| `*.py`（散落的）| 脚本 | 前序任务的执行脚本（将逐步归档到 ref/）|

---

## 6. Agent 行为准则

1. **先读本文档，再开工**——不要凭假设操作
2. **任务先登记 roadmap，再动手**——不要无声地干活
3. **产物归档到 ref/<任务名>/**——不要散落根目录
4. **完成后写总结到 completed_tasks.md**——尤其是可复用方法论
5. **私钥禁删禁传**——它是唯一凭证
6. **现网文件只读**——产物写到服务器 `~/zw_open_dialogue_data_expand/`
7. **遇到不确定就问用户**——不要自行猜测关键决策
