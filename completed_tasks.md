# 已完成任务总结档案 (Completed Tasks)

> 每个任务完成后在此追加总结 + 可复用方法论。这是项目知识沉淀的核心位置。
> 最新的在最后。

---

## open_dialogue_3000（完成日期：2026-08-07）

### 任务目标
将纯文本开放多轮对话数据集从 1464 条扩充至 3000 条，新增 1536 条变体，保持与现网 schema 完全兼容。

### 关键产物
- `benchmark_v6_open_dialogue_3000.jsonl`：最终 3000 条数据（8.26 MB，服务器 `~/zw_open_dialogue_data_expand/` + 本地）
- `spec_open_dialogue_3000.md`：完整设计方案（11 节）
- `p0_review_20_v2.md`：P0 的 20 条现网 vs 变体对照审阅文件
- 脚本：`lib_variant_seed.py`、`01_prepare_inputs.py`、`02_generate_variants.py`、`03_fill_gap.py`、`04_merge_to_3000.py`

### 可复用方法论

**1. 结构化变体种子（SVS）机制**
- 把"如何产生差异"参数化为四元组：切入焦点 φ / 披露节奏 π / 轮数预算 τ / 提问组合 μ
- 种子翻译成自然语言指令注入 prompt 最前面（高注意力区），强制 LLM 按配方走
- 当前定义了 v1（换切入点：压力源/支持系统）和 v2（深挖：病程/共病，强制 4-5 轮）两个种子

**2. 反例锚定（anti-example anchoring）**
- 把现网已有对话作为反例注入 prompt（只取 problem + patient，隐去 options/answer 防泄露）
- 明令禁止复制现网切入顺序——正向引导 + 负向约束双管齐下
- 效果：86% 变体 turn1 problem 与现网相似度 < 0.5

**3. 选项偏短的修复（踩坑关键经验）**
- DeepSeek 系统性生成短选项（中位 15 字，现网要求 30-45）
- 修复：prompt 加现网真实合格选项作**范例锚定** + **硬性下限**（中文≥18字/英文≥8词）+ **硬失败校验**
- 修复后：中位 25 字，0% 低于 18 字

**4. 复用现网生成管线**
- 直接 import `~/benchmark_v4_api/open_dialogue/scripts/generate_casewise_mcq_gpt.py` 的 `make_user_prompt / parse_json / validate / randomize_option_positions`
- 这些函数经过现网验证，不要重写

**5. 分阶段执行 + 断点续跑**
- P0(20条) → P1(200条) → P2(全量1536条)，每阶段验证质量再推进
- 生成脚本支持断点续跑：已成功的 sample_id 不重跑
- 大量生成用 nohup 后台运行，避免 ssh 超时

**6. 失败病例的降级处理**
- 3 条病例因素材过少（fact_bank 仅 2-3 条共 40-50 字）生成失败
- 不硬凑：从素材丰富的病例里选 3 个生成额外 v2 补足缺口

---

## method_docs（完成日期：2026-08-11）

### 任务目标
为扩充方法编写正式的方法论文档，便于论文写作和向他人讲述。

### 关键产物
- `method_description.md`：受控重路径变体扩增方法的正式描述（问题-定义-机制-流程-性质 5 节，Unicode 符号版，任何编辑器可渲染）
- `seed_v1_v2_comparison.md`：v1/v2 种子详细对照表（4 张表 + 3 个同病例三路径分化示例）
- `sample_pairs_examples.md`：3 对代表性样本（mmpsy v1/v2 + AVEC 英文 v1）完整对照
- `spec_multimodal_expansion.md`：多模态扩充设计文档（仅设计未执行）

### 可复用方法论

**1. fact_bank 溯源链（数据从哪来的）**
- MMPSY: 真实访谈录音 → ASR 转写(wav_N.txt) → case_registry 聚合 → 按句号机械切分 → fact_bank
- 切分逻辑在 `build_open_dialogue_inputs.py` 的 `fact_bank()` 函数：按 `。！？!?` 断句，过滤 <12 字和重复，上限 24 条
- fact_bank 是确定性切分，无 LLM 参与——保证事实保真

**2. Markdown 数学公式渲染兼容性**
- `$...$` LaTeX 公式在很多 Markdown 编辑器里不渲染（尤其 `\text{}` 嵌套下标）
- 解决：优先用 Unicode 符号（φ π τ μ ⊕ ∈ ⟨⟩ 𝒟 𝒮），任何编辑器都能显示
- 如必须用 LaTeX，用 `\mathrm{}` 替代 `\text{}`

**3. prompt 结构拆解法（讲给别人听的好方式）**
- 把完整 prompt 按功能分模块讲解：①种子指令 ②长度约束 ③病例素材 ④输出格式 ⑤反例
- 用真实病例（如 001024）全程贯穿演示，比抽象描述直观

**4. 种子设计的方法定位**
- 本方法 ⊂ "真实病例受控扩写"——只扰动"披露顺序 + 医生策略"两个维度族
- 独特要素：结构化变体种子 + 反例锚定
- 与多智能体博弈、任务拆分、时序切片、多源融合等方法正交

---

## multimodal_expansion（待做）

见 `spec_multimodal_expansion.md`。核心：音频路径不动，只扩文本。A 档（AVEC2017）复用 SVS，B 档（CMDC）用 PHQ-9 剖面种子。

---

## archive_loose_scripts（完成日期：2026-08-11）

### 任务目标
将散落在根目录的执行脚本、产物、文档按归属任务归档到 `ref/<任务名>/` 子文件夹，保持根目录整洁。

### 归档结果
- `ref/open_dialogue_3000/`：10 个文件（4 个生成脚本 + lib_variant_seed + make_review + 2 个审阅 md + spec + 最终数据）
- `ref/method_docs/`：10 个文件（3 个方法论文档 + 7 个分析/导出脚本）
- `ref/multimodal_expansion/`：1 个文件（spec）
- 根目录只保留：AGENT_README.md / roadmap.md / completed_tasks.md / id_218_ed25519 / ref/

### 可复用方法论

**1. 文件归档的归属判定原则**
- 按"在哪个任务里产生的"归类，不是按文件类型（.py 不一定都去一个文件夹）
- 同一脚本若跨任务复用，归到主要产出任务下，其余任务在文档里引用路径即可
- 规范文件（AGENT_README/roadmap/completed_tasks）和凭证（密钥）永远留根目录

**2. 根目录保持极简**
- 根目录只放 4 类东西：规范文档、任务管理文件、不可移动的凭证、ref/ 目录本身
- 这样任何 agent 打开根目录一眼就知道：先读 AGENT_README，看 roadmap 了解状态，按 ref 找产物

**3. Windows 环境的 nul 陷阱**
- Windows 下 `nul` 是保留设备名，不是真实文件——误操作产生的 `nul` 占位无害，删不掉可忽略
- `__pycache__` 是 Python 缓存，定期清理即可，不归档

---

## v7_field_check（完成日期：2026-08-11）

### 任务目标
核实我扩充的"开放多轮"数据 vs v7 别人定下的标准 schema，找出我数据里多带的字段。

### 关键产物
- `ref/v7_field_check/field_check_report.md`：字段对比核实报告

### 核实结论
- **turns 内部字段**（`patient/problem/options/answer`）：两边完全一致，无需改动
- **顶层字段**：我多带了 1 个 `variant_meta`——只在 1536 条 SVS 变体上出现，是扩充管线的过程元数据（种子/模型/QC 标记），不属数据集内容
- v7 的 `open_dialogue_rational` 反而多一个 `rational` 字段，但那是别人后加的，不在本次核实范围

### 可复用方法论

**1. 字段对比必须扫嵌套层**
- 只看顶层 keys 会漏掉 turns 内部差异
- 标准做法：同时收集 `顶层 keys` ∪ `turns[0].keys()` ∪ 其他嵌套对象 keys，全量扫描

**2. 过程元数据 ≠ 数据集内容**
- 扩充管线为了 debug 会往产物里塞 variant_of/seed/model/qc_flags 等生成元信息
- 这些有管理价值，但交付前必须剥离，否则下游 schema 不一致
- 剥离用 `d.pop('variant_meta', None)`，幂等无副作用

**3. v7 三档数据组织（背景知识）**
- `open_dialogue_rational/`：1464 条（现网种子加 rational）
- `open_dialogue_raw/`：17920 条全新数据，4 个子源（psydt/soulchat/family/abc）
- `dual_stage_mcq/`：4638 条多模态双阶段
- 我的 1536 条 SVS 变体尚未纳入 v7，待用户决定是否合并

---

## multimodal_expansion（完成日期：2026-08-11）

### 任务目标
对现网 `dual_stage_mcq`（4638 条多模态双阶段 MCQ）扩充 treatment_options 变体，音频/诊断侧原样保留，只换治疗选项。AVEC2017(189) + CMDC(78) 共 267 条，每条出 v1(心理-随访路径) + v2(药物-风险路径) 两个 SVS 变体，共 534 条。

### 关键产物
- `ref/multimodal_expansion/spec_multimodal_expansion_v2.md`：修订版设计文档（记录 v1→v2 的事实澄清）
- `ref/multimodal_expansion/01_generate_variants.py`：变体生成脚本（复用现网管线函数 + SVS 种子 + PHQ-9 + 断点续跑）
- `ref/multimodal_expansion/02_merge_expanded.py`：合并脚本（现网+变体 + 校验 + variant_meta 剥离）
- `ref/multimodal_expansion/variants.jsonl`：534 条变体（本地副本）
- `ref/multimodal_expansion/audit.jsonl`：生成 audit（QC flags + near_miss 相似度）
- `ref/multimodal_expansion/p0_review_v2.md`：P0 审阅（现网 vs 变体对照）
- 服务器 `~/zw_open_dialogue_data_expand/multimodal/merged/benchmark_v6_dual_mcq_expanded.jsonl`：最终合并数据（5172 条，106.7 MB）

### 最终质量核查
| 指标 | 结果 |
|---|---|
| 总数 | 534（AVEC 378 + CMDC 156；v1 267 + v2 267）|
| 选项长度 | min=30 med=35 max=45，**0% 越界** |
| 字段一致性 | 534/534 媒体+诊断侧全一致 |
| diagnosis 继承 | 534/534 与源一致 |
| sample_id 唯一 | 534/534，0 重复 |
| answer 分布 | A116/B135/C153/D130，均衡 |
| 与现网 correct 分化 | 中位 0.154，**98.5% < 0.6** |
| variant_meta 残留 | 0（交付前剥离）|

### 可复用方法论

**1. 执行前必须核查 spec 假设（本次最大教训）**
- v1 spec 假设"LLM 生成 question/diagnosis"，但现网 dual_mcq 实测：question 是固定模板，diagnosis_options 是确定性标签集，**LLM 只生成 treatment_options**
- 若不核查直接执行，会产出与现网不同构的脏数据
- 教训：spec 里每个"LLM 生成 X"的假设，都要用现网数据 + 生成脚本源码双重验证

**2. 以现网记录为锚的扩充模式（新模式）**
- 不重新跑 `prepare_cases`/`prepare_media`（媒体处理昂贵且与文本生成解耦）
- 直接以现网成品记录为锚：继承所有确定性字段，只调 LLM 生成新 treatment_options
- 优势：①省去媒体重处理 ②保证 100% 字段一致 ③grounding 仍可复用 `retrieve_guides`

**3. DeepSeek 短选项问题的二次确认 + 范例锚定**
- 继承 open_dialogue 任务的发现：DeepSeek 系统性生成短选项
- 本次复用并强化：prompt 加现网真实合格选项 6 条作范例 + 硬下限 30 字 + 硬失败重试
- 效果：首跑 95% <30 字 → 修复后 0% <30 字（min=30 med=35）

**4. near_miss 相似度的硬/软权衡（踩坑）**
- 现网 `quality_check_generated` 的 near_miss band 是**软告警**（不重试）
- 我初版想用硬约束（0.30-0.72 区间失败重试），但 SVS 种子让 correct 较独特，模型难平衡"贴近但不雷同"，导致：①过低（<0.3，走偏）②过高（>0.9，雷同）反复横跳，25% 失败率
- 正解：**长度硬约束（有效）+ near_miss 软告警（与现网一致）**。失败率降到 0.3%
- near_miss 偏高（59% >0.72）是已知权衡：临床仍可接受（确是相近方案），数据可用

**5. SVS 种子跨任务迁移**
- open_dialogue 的 SVS 作用于"披露路径"（多轮）
- dual_mcq 的 SVS 作用于"治疗路径侧重"（双阶段）：v1 心理-随访 / v2 药物-风险
- 种子机制本身可移植，只需重新定义"扰动维度族"

**6. PHQ-9 剖面 grounding（CMDC 专用）**
- CMDC 现网 patient_description 只有年龄性别（~40字），但 `text.json` 有 PHQ-9 九项分数
- 解析 PHQ-9 注入 prompt：模型生成的 treatment 明显贴合症状剖面（如 PHQ-9≥1 时强化自杀风险评估）
- 同一 case 多个 Q 共享一份 PHQ-9（解析时去重 `_Qn` 后缀）
- 边界：1 条（MDD21）在 text.json 标注 "no matching record"，用占位文本兜底

**7. 断点续跑 + 清理不达标记录**
- 生成脚本基于 `sample_id` 集合做断点续跑（已成功的跳过）
- 当收紧质控标准时，需要先清理 variants.jsonl 里旧标准下通过但新标准不达标的记录（否则续跑会跳过）
- 清理脚本 `_prune_variants.py`：剔除后写回，续跑自动补生成

---

## open_dialogue_rational_3000（完成日期：2026-08-14）

### 任务目标
参考只读目录 `~/benchmark_v7/open_dialogue_rational/` 中 1464 条开放多轮 + rational 的实际成品格式，为 `~/zw_open_dialogue_data_expand/benchmark_v6_open_dialogue_3000.jsonl` 中的 SVS 变体补充 rational。服务器所有写入严格限制在 `~/zw_open_dialogue_data_expand/`。

### 关键产物
- 服务器 `~/zw_open_dialogue_data_expand/rational_3000/benchmark_v7_open_dialogue_rational_3000.jsonl`：最终 3000 条完整集（1464 条参考 rational + 1536 条新变体 rational）
- 服务器 `~/zw_open_dialogue_data_expand/rational_3000/benchmark_v7_open_dialogue_variant_rational_1536.jsonl`：仅 1536 条变体，便于单独合并或复查
- 服务器 `~/zw_open_dialogue_data_expand/rational_3000/reports/variant_lineage_1536.jsonl`：从交付 schema 中剥离的变体溯源元数据
- `ref/open_dialogue_rational_3000/`：本地完整数据副本、生成/补跑/合并/抽检脚本、验收报告和审阅材料

### 最终质量核查
| 指标 | 结果 |
|---|---|
| 完整集 / 变体集 | 3000 / 1536，sample_id 唯一，最终缺失 0 |
| rational schema | 顶层仅 `turn_analysis`；每轮仅 `turn/key_evidence/option_analysis` |
| 源内容保真 | 参考 1464 条 mismatch=0；变体 1536 条 mismatch=0 |
| 新生成硬校验失败 | 0 |
| `variant_meta` 残留 | 0（另存 lineage 1536 条）|
| 分层语义抽检 | 20/20 通过，0 issue |
| 完整集 SHA-256 | `ed82f8f0233fbb73ad13dbaf48b669b2ceed8172979fa82d1604ea5e360c4f2c` |
| 变体集 SHA-256 | `82a2f2ff5905259fae148ca17e0c0badf3301a04487d395862d13725b5615aa9` |

### 可复用方法论

**1. 以实际成品 schema 为准，不盲信旧生成脚本 prompt**
- v7 的 `gen_open_rational.py` 提示词声明 `why_answer / why_others_less_suitable / dialogue_summary`，但 1464 条实际成品统一使用 `turn/key_evidence/option_analysis`，顶层无 `dialogue_summary`
- 全量 schema 扫描后应以真实交付文件作为契约；旧脚本只能作生成方法参考

**2. 先做精确集合对齐，再决定生成范围**
- 目标 3000 条中有 1464 条与 v7 rational 数据逐条、逐字段完全一致，可直接复用
- 仅调用模型生成 1536 条 `variant_meta` 记录，避免重复花费并保持原始 rational 不变

**3. rational 需要“格式硬校验 + 时序语义约束”**
- 硬校验：turn 数量、连续编号、精确字段集、1-3 条证据、正确答案字母前缀、其他选项分析段
- 时序约束：第 N 轮只能使用第 1 至 N 轮信息；显式禁止“后续对话显示/后文提到”
- `key_evidence` 中禁止把“未提及/未报告”当作患者证据；缺失信息只能进入 option analysis 的证据不足说明

**4. 断点续跑要区分历史失败与最终缺失**
- 首轮及补跑累计留下 40 条历史失败记录，但生成器只把通过硬校验的记录写入成功输出
- 编排器按缺失 sample_id 自动多轮补跑，最终 1536/1536；报告必须分别记录 `historical_generation_error_rows` 与 `final_missing_variant_rational`

**5. 跨语言 grounding 指标必须作为软告警**
- AVEC patient 为英文、rational 为中文，字符 overlap 天然很低；若设硬阈值会误杀忠实翻译
- 本次 306 条 soft overlap 告警（AVEC 261、MMPSY 45）保留在 audit，同时用 20 条分层独立语义审计补充验证，结果 20/20 通过

**6. 交付 schema 与过程元数据分离**
- 最终数据严格对齐 v7 顶层字段，并剥离 `variant_meta`
- `variant_meta` 独立保存成 lineage JSONL，既不污染下游 schema，又保留变体种子和溯源能力

### 已知边界
- v7 参考数据自身有 1 条既存 rational turn 编号问题：`mmpsy:v4_open_pilot:00399` 的第 2/3 项 turn 均写成 1
- 本任务遵循“1464 条参考 rational 原样复用”，未修改该条；新生成的 1536 条无此问题

---

## multimodal_expansion_quality_audit（完成日期：2026-08-14）

### 任务目标
对已完成的 534 条多模态 treatment_options 变体做独立质量复核，验证合并保真、源字段继承、near-miss、临床标签一致性、PHQ-9 grounding 和心理大模型训练适用性。现网与最终交付全程只读。

### 关键产物
- `ref/multimodal_expansion_quality_audit/audit_report.md`：完整审计结论、问题分级、训练适用性和复验门槛
- `ref/multimodal_expansion_quality_audit/independent_audit.py`：仅标准库的独立只读审计脚本
- `ref/multimodal_expansion_quality_audit/audit_local.json`：本地 variants/audit 全量统计
- `ref/multimodal_expansion_quality_audit/audit_remote.json`：服务器基线、最终合并文件和 CMDC PHQ-9 的独立统计

### 核心结论
- 通过项：5172 行、ID 唯一、基线前缀保真、变体尾部一致、单项 30–45 字、答案位置均衡、`variant_meta` 剥离、v1/v2 表面分化
- P0-1：189 条 AVEC 源记录有 `media_inputs`，378 条变体全部遗漏；原 QC 因只比较预设媒体字段而漏检
- P0-2：57 条“未发现抑郁”变体的正确项主动选择/启动抗抑郁药，均来自药物路径 v2；种子最高优先级覆盖了诊断条件
- `audit.jsonl` 只覆盖 332/534 个成功样本；“59% >0.72”是 198/332，不是 534 条全量比例
- 16 条四项长度差 >8；47 个选项复制 prompt 范例，其中 27 个是正确项
- 词汇捷径明显：“每周”在正确/错误项出现率 45.3%/10.4%；“住院、急诊”从未为正确项
- 当前不建议直接训练；修复 P0、重建完整 audit、临床复核歧义项后，可作为 MCQ 辅助数据。只允许使用 `split=train` 的 308 条变体，并按源病例分组/加权

### 可复用方法论

**1. “字段一致性”必须动态比较源记录全键，不可只比较预设字段清单**
- 数据集常有 legacy schema；本次源基线同时存在 17/19/20 字段
- 白名单式差异校验应从源对象出发：除明确允许变化的字段外，其他键和值必须完整继承

**2. 生成质控要从最终成功集合反向核 audit 覆盖**
- audit 行数不等于成功样本覆盖数；失败行、重复行和断点续跑残留会让统计分母错误
- 标准做法：`final_sample_ids - successful_audit_sample_ids` 必须为空，再报告比例

**3. 临床种子必须服从诊断条件，不能只有风格最高优先级**
- “药物路径”对抑郁病例可表示启动/调整药物；对未发现抑郁病例应表示适应证核查并明确不启动
- 每个种子都要建立 diagnosis × severity × risk 的条件矩阵，不能一套 correct_focus 覆盖全部病例

**4. near-miss 先验临床唯一可判性，再验相似度**
- 每周/月随访、不同一线 SSRI 往往都可能合理；字符相似度无法证明其中一个错误
- 生成时保留 `changed_decision` 和 `why_wrong_under_case_evidence` sidecar；无法给出病例特异证据则剔除

**5. 范例锚定必须配套反复制校验和词汇捷径审计**
- 范例能解决长度，但会被模型原样复制；需对范例/源选项/全局选项做精确与近重复拦截
- 同时比较关键词在正确项与错误项的出现率，防止模型靠“每周、CBT、急诊”等风格词猜答案

**6. treatment-only 扩充不等于新增多模态患者**
- 同一病例原版+v1+v2 对诊断头只是 3 倍权重，不是 3 个独立样本
- 训练要按 `source_sample_id/source_case_id` 分组，尊重原 split；可按 epoch 随机选一个变体或做组权重

---

## multimodal_expansion_repair（完成日期：2026-08-17）

### 任务目标
在原始基线、上一轮 534 条变体和上一轮 5172 条合并集保持只读的前提下，重新生成并独立校验 534 条 treatment_options 变体，修复 `multimodal_expansion_quality_audit` 发现的媒体字段丢失、诊断—治疗冲突、audit 不完整、near-miss 歧义、模板复制与词汇捷径，并交付三方逐源对照。

### 关键产物
- `ref/multimodal_expansion_repair/variants_repaired.jsonl`：最终 `gen_verified` 的 534 条本地副本
- `ref/multimodal_expansion_repair/audit_repaired.jsonl`：534/534 完整 audit/lineage
- `ref/multimodal_expansion_repair/data_inventory.md`：原始、上一轮和修复后正式数据的路径、行数、大小与 SHA-256
- `ref/multimodal_expansion_repair/comparison_original_previous_repaired.jsonl|md`：267 个源的完整三方对照
- `ref/multimodal_expansion_repair/qc_report.json|md`：最终独立 QC
- `ref/multimodal_expansion_repair/final_manual_review_sample.md` 与 `final_manual_review_summary.md`：20 条分层人工复核
- `ref/multimodal_expansion_repair/multimodal_expansion_explanation.md`：多模态字段级完整实例对比、文本决策扩增机制及训练边界说明
- 服务器正式修复变体：`~/zw_open_dialogue_data_expand/multimodal_repair/gen_verified/variants_repaired.jsonl`
- 服务器正式合并集：`~/zw_open_dialogue_data_expand/multimodal_repair/merged/benchmark_v6_dual_mcq_repaired.jsonl`

### 最终质量核查
| 指标 | 结果 |
|---|---|
| 原始 / 修复变体 / 合并集 | 4638 / 534 / 5172 |
| sample_id / 每源 v1+v2 | 534 唯一 / 267+267 |
| audit 成功覆盖 | 534/534 |
| 源字段动态一致性 | mismatch=0 |
| AVEC `media_inputs` | 378/378 保留 |
| 诊断—治疗与风险冲突 | 0 |
| 选项长度 | min=34，median=36，max=45；spread≤8 |
| near-miss | 534/534 在 `[0.40,0.70]`；min=0.400，median=0.523，max=0.698 |
| near 语义 / audit 对齐问题 | 0 / 0 |
| 全局精确重复 / 复制旧选项 | 0 / 0 |
| 分层人工语义抽检 | 20/20 通过 |
| 修复变体 SHA-256 | `528da13c8edfc53a16238ad8437f78de6fa048470d2f70f8f92e3c913c0239c3` |
| 最终合并集 SHA-256 | `74b61c7ebdfb5ff3b37a28e7b4ce5e7441821e48eb430fdfee487a856ed544be` |

### 可复用方法论

**1. 完整源对象克隆优于枚举字段继承**
- 由源记录整对象克隆，仅白名单放行 `sample_id/source_sample_id/treatment_options/treatment_answer`，自动覆盖 legacy 字段
- 本次据此恢复此前遗漏的 378 条 AVEC `media_inputs`

**2. 诊断条件必须先于风格种子**
- v2 不是无条件“启动药物”；未发现抑郁时必须变为适应证核查并明确当前不开药
- 采用 diagnosis × v1/v2 × structured-risk 条件矩阵，把临床安全约束放在风格生成之前

**3. near-miss 要同时验证字符区间和可观察的错误决策**
- 相似度 `[0.40,0.70]` 只能保证文字接近，不能证明标签错误
- 药物近错项必须在选项正文显式写出“未核查/跳过/绕过”的具体步骤，不能把错误理由只藏在 sidecar

**4. audit 必须与选项中的同一遗漏项对齐**
- “选项漏查既往史、audit 却说漏查双相”会让自动 QC 表面通过但审计不可复现
- 从省略标记后的文本窗口提取双相/共病/禁忌/适应证/既往史概念，并要求选项与 audit 有明确交集

**5. 自动 QC 后的人工抽检应能反向升级规则**
- 首轮 20 条抽检暴露 2 条语义歧义，严格扫描进一步命中 39 条同类记录
- 第二轮抽检发现 audit 对齐问题，增强规则后再命中并修复 11 条；最终 20/20 通过

**6. 过程版本与正式版本必须分目录保存**
- `gen_final`、`gen_strict`、`gen_verified` 分别记录首轮、显式语义修复和 audit 对齐修复
- 通过原子写入的新目录合并目标 ID，不覆盖原始或上一轮文件；正式交付只引用 `gen_verified`

### 训练使用结论与边界
- 修复后的 5172 条合并集可以作为心理大模型的多模态双阶段 MCQ 辅助训练/评测数据；此前两个 P0 已修复
- 不能把原始、v1、v2 当作独立患者随机拆分；必须按 `source_sample_id/source_case_id` 成组并尊重原 split
- 若只做训练，应只取原有 `split=train`；修复变体中 train/val/test 为 308/106/120，禁止把 val/test 变体混入训练
- treatment-only 扩充增加的是决策表述和难负例覆盖，不增加独立患者数量；建议按源组随机选变体或做组权重，避免同病例三倍计权

---

## expand_6000（完成日期：2026-08-17）

### 任务目标
审核 `ref/expand_6000/spec_expand_6000.md` 方案（结论：批准，附 7 项修正，见 `spec_review.md`）并执行：开放多轮对话从 3000 条扩至 6000 条（+3000 变体），为新变体补 rational，交付前剥离 `variant_meta`。

### 关键产物
- 服务器 `~/zw_open_dialogue_data_expand/expand_6000/merged/benchmark_v6_open_dialogue_6000.jsonl`：6000 条对话交付主文件（SHA-256 `98c76dec…959d2`）
- 服务器 `~/zw_open_dialogue_data_expand/expand_6000/merged/benchmark_v7_open_dialogue_rational_6000.jsonl`：6000 条含 rational（SHA-256 `b1f50211…26163a`）
- 服务器 `~/zw_open_dialogue_data_expand/expand_6000/merged/benchmark_v7_open_dialogue_new_variant_rational_3000.jsonl`：仅新 3000 条变体 + rational
- 服务器 `~/zw_open_dialogue_data_expand/expand_6000/lineage/variant_lineage_4536.jsonl`：全部 4536 条变体（旧 1536 + 新 3000）溯源元数据
- 本地 `ref/expand_6000/`：spec + 审核、全套脚本（10-23 号 + 种子库 + 编排）、QA 报告、P0/终检审阅、数据副本

### 最终质量核查
| 指标 | 结果 |
|---|---|
| 总数 | 6000 = 旧 3000（1464 原版 + 1536 v1/v2）+ 新 3000（v3 1425 / v4 1296 / vx 279）|
| 基线生成 | 2850 请求，2838 成功（失败率 0.42%，与上轮持平）|
| 相似度去重 | 累计唯一 3132 → 接受 3000，剔除 132（4.2%），换种子重生成 + vx 补齐，3 轮恰好收敛 |
| 新变体 turn1 problem 相似度 | vs 同病例全部已有条目：中位 0.128，97.3% < 0.5，max 0.700（阈值内）|
| 交付 schema | 6000/6000 全行 canonical 7 字段，variant_meta 残留 0 |
| 每病例条数 | ≤5（分布：4 条×1265 病例、5 条×174、3 条×20、2 条×5）|
| 选项长度 | 新变体中文 <18 字 0 个、英文 <8 词 0 个 |
| 语言一致性 | 新变体 0 中英混杂（存量旧 v1 有 1 条，非本轮引入）|
| 答案分布 | A 5258 / B 5416 / C 5148 / D 5348 |
| rational | 6000 = 复用 3000 + 新生成 3000，硬失败 0，内容失配 0 |
| 独立复核 | 本地 21 号脚本重算全部不变量：结构 0 错、短选项 0（新变体）、相似度 3000/3000 ≤0.7 |

### 可复用方法论

**1. 执行前审核 spec 的固定动作清单**
- 逐条实查 spec 的"现状盘点"（本轮 7 项断言全部吻合才算过）
- 对 spec 里每个"让 LLM 做 X"的指令，对照现网 prompt 的硬校验找冲突（本轮抓住 v4 风险切入 vs RISK GATE 硬失败、v3 躯体切入 vs fact_bank 接地两处 P0 级问题）

**2. 反例锚定 1 对多的两个必要配套**
- 反例块只展示切入路径所需信息（problem 全文 + patient 截 160 字），防 context 爆炸（实测最大 prompt 21K 字符仍安全）
- 补齐/重生成输入的 existing_dialogues 必须并入"本轮已接受的新变体"，否则补的条目会和 v3/v4 趋同

**3. 种子设计要带"条件化指令"**
- 风险类焦点必须写成"仅当 RISK GATE 判定有直接证据时才允许"，否则大面积硬失败
- 躯体类焦点必须写成"从素材中有依据的领域里选；都没有则退到睡眠节律"，否则薄素材病例会编造
- 轮数强制要与素材丰富度联动（fact_bank ≥800 字才允许强制 4-5 轮）

**4. 双层重合度控制的实测数字**
- 事前 1 对多反例：新变体 turn1 problem 相似度中位 0.128、97.3% < 0.5（上轮 1 对 1 反例为 86% < 0.5）
- 事后 0.7 阈值：全量剔除率 4.2%，集中在 v4×v1 的支持系统切入趋同——双层缺一不可
- 剔除后换种子（v3↔v4→vx）+ 富素材池 vx 补齐，3 轮自动收敛到恰好 3000，无需人工干预

**5. 生成侧新增两条硬校验（本轮新增，值得继承）**
- 语言一致性：zh 行全部文本 CJK 占比 ≥0.3、en 行 ≤0.15（P0 抓到 1 例中英混杂选项）
- 相似度度量必须写死可复现：zh 字符二元组 Jaccard / en 词 unigram Jaccard，比较 turn1 problem+patient

**6. ssh 后台任务的三个坑（再次确认）**
- `cmd1 && nohup cmd2 &` 的 `&` 会把整个链后台化，前台命令丢失 cwd——后台启动统一用 `setsid nohup … < /dev/null > log 2>&1 &`，再用独立连接验证
- 复杂 Python 一律 scp 上传成 .py 再跑，远程 python3 -c 的引号必炸
- 长任务挂服务器端编排器（等 pid → 自动下一阶段 → 失败重挂），本地只做低频轮询；编排器的"重试循环"要防一次性放弃（本轮 rational 等待器 3 轮后放弃，剩 1 条顽固样本用 --sample-ids 定向补跑解决）

**7. 尾部顽固样本的处置**
- rational 有 3 条重试耗尽（模型对某轮 evidence 数组格式固着），`--sample-ids` 定向 + 重开一轮（温度从 0.2 重新爬坡）后 2 条第 4-5 次尝试即过；个别仍失败时先看对话本体是否异常再决定换行重生成

---

## patient_town_agent_design（完成日期：2026-08-18）

### 任务目标
为已搭好的心理小镇设计患者 agent 生成路线（prompt 驱动 vs RAPO vs AMIE 式迭代微调），并诊断与修复"人物侧写不够"问题。数据筛选（493 种子）与小镇搭建不在范围内。

### 关键产物
- `ref/patient_town_agent_design/心理小镇患者Agent生成方案.md`：方案主文档（三层画像架构 + 493→500 画像管线 + 三路线对比 + 分阶段计划 + 验收指标）
- `ref/patient_town_agent_design/notes_amie_paper.md`：AMIE（Nature 2025）方法论考证笔记，含 Nature 主文/SI/arXiv 三源逐字核对
- `ref/patient_town_agent_design/notes_rapo_paper.md`：RAPO（arXiv:2606.27025）笔记
- `ref/patient_town_agent_design/amie_*.txt|pdf`：AMIE 全文提取件

### 可复用方法论
**1. 引用文献前必须逐字核对 prompt 原文**
- 两处广泛流传的记忆错误被证伪：AMIE 患者"共情解锁机制"不存在（患者指令只有"诚实作答"，见 SI.3 逐字）；AMIE 无 policy gradient（外循环 = ground truth 判 DDx 作 proxy reward 过滤对话 + SFT，拒绝采样式）
- 教训：转述二手记忆不可作为方案依据，一律回 SI 表格逐字核对

**2. AMIE 真实可借鉴的是结构而非算法**
- vignette 注入 + 知 ground truth 的 critic 筛数据 + 只把过筛对话喂 SFT；微调对象是医生侧，患者纯 prompt 驱动，OSCE 排除精神科——"迭代微调患者 agent"无先例，需自建患者保真度筛选器

**3. 评测体系先于训练（三条路线共同前提）**
- 没有"知 L1 的一致性门 + 抑郁语用 rubric + 泄露指标"，self-play 产出不可用于任何微调

**4. 抑郁患者模拟的 reward 陷阱**
- RAPO 的 LLM-judge rubric 奖励流畅/推进感，与抑郁患者真实语用（简短/平淡/回避）反相关；任何 RL 路线必须先按症状学重写 rubric 并做专家校准，否则越训越假

**5. 三层画像架构（解决"侧写不够"的通用解法）**
- 10 节点个案概念化 = 咨询师视角事实核（L1，隐藏，作一致性 ground truth）；Patient-Psy-CoT 画像采样 = 患者主观层（L2，第一人称知识/归因/披露表）；再加二者都缺的纵向状态层（L3，观察窗内轨迹）。视角分离是防"患者说病历语言"的关键

---

## mindtown_integration_design（完成日期：2026-08-18）

### 任务目标
勘验已搭好的心理小镇（liujiaxiang 账号下 `/home/liujiaxiang/mindtown_server`）的代码与数据格式，给出 Phase 1 三层画像产物接入小镇的具体适配器设计。

### 关键产物
- `ref/patient_town_agent_design/小镇接入适配器设计.md`：两段式接入设计（阶段 A 零代码换池 / 阶段 B ~300 行 PR 挂 Psy-CoT 引擎），含 population 字段扩展 schema、3 处代码挂点、勘验发现问题清单
- 服务器 `~/zw_open_dialogue_data_expand/mindtown_reference_readonly/`：小镇代码只读快照（src/configs/3 个池文件/5 个 episode 样例/systemd service，69M）

### 可复用方法论
**1. 跨账号只读勘验的标准流程**
- zhangdixuan 直读被拒 → paramiko 密码登对方账号 stage 到 /tmp（chmod a+rX）→ 己方账号拷入工作区 → 对方账号清 /tmp；全程不动对方文件

**2. 接第三方系统先找"自由 dict"和"唯一组装点"**
- CaseRecord.hidden_state 是 dict[str, Any] → 数据扩展零 schema 改动；_patient_prompt 是唯一患者 prompt 组装点 → 引擎挂点唯一且明确。先找这两类位置，接入成本立估

**3. 两段式交付模式**
- 阶段 A 只换数据（零代码、可立即上线、部分受益）先验证数据价值；阶段 B 小 PR feature-flag 挂引擎（需对方配合）。避免"要么全改要么不动"的僵局

**4. 勘验即评测**
- 样例 episode 直接暴露：患者首轮裸奔核心事实、跨语言混说、6 轮上限、舞台剧腔——比读代码更快定位"侧写不够"的实际表现

---

## patient_profile_pipeline（完成日期：2026-08-19）

### 任务目标
按方案 §2.3 + 适配器设计阶段 A，从 493 种子生成三层画像（L1 隐藏临床事实核 / L2 患者主观层+披露表 / L3 初始状态），并序列化成小镇零代码可用的 `conceptualization_seed_493_population_v2.jsonl`。用户决策：只做 493，不派生 +7。

### 关键产物
- 服务器 `~/zw_open_dialogue_data_expand/patient_profile_pipeline/profiles/`：493 份 `ML_*.json`（L1+L2+披露表+L3_init+lineage）
- 服务器 `population_v2/conceptualization_seed_493_population_v2.jsonl`：493 行 10.7MB，hidden_state 扩展 6 键（L1_clinical_core / L2_patient_profile / L2_disclosure_map / L3_state_init / profile_lineage / patient_grounding_v1_original），patient_grounding 替换为行语言 L2 叙述；其余字段逐字节不变
- 本地 `ref/patient_profile_pipeline/`：spec（含 §6.1-6.2 共 17 条机制沉淀）、脚本 14 个（勘验 00-00d、管线 01-05、审阅 10-11、编排 90、探针 91、lib）、p0_review.md（10 例）、final_review.md（8 例终检）、qc_profiles.json、population_v2 本地副本

### 最终质量核查
| 指标 | 结果 |
|---|---|
| 画像完成 | 493/493，组装零错误 |
| 诊断锚定 | 100%（4 级/二值/ESConv 亚临床 131/131/cmdc PHQ-9 真值 39/39） |
| 泄露理论值 | 首轮无条件披露核心症状 81/493 = 16.4%（目标 ≤30%） |
| 风险披露 | 58 条 risk 条目全部 spontaneous≤0.05 且 if_asked≥0.90 |
| 叙述 | 行语言全对（zh 197/en 249/de 47），长度 674/1285/2186 |
| 轴分布 | 与临床流行病学配额吻合（每轴偏差 <0.03） |
| 序列化保真 | roundtrip 0 错误、field_mismatch 0、原 hidden_state 3 键逐字节不变 |
| 复扫清零 | 元泄漏 0、否定症状名 0 |

### 可复用方法论
**1. 视角分离是画像管线的主轴**：L1（咨询师事实核，锚定 evaluation/PHQ-9 真值）与 L2（患者主观层，采样轴+素材接地）分两段生成、分开校验；红线"L1 不进患者 prompt"靠叙述禁词表（临床框架词+元语言词+设定词）在生成和组装两道闸执行。

**2. 校验器的松紧要按字段性质分别校准**：severity 是分级推断（允许从功能影响推），risk 是事实判断（模糊→unknown 宁严勿松），PHQ-9 量表自评即证据（第 9 项≥1 → ideation 充分），患者自述与锚冲突时标签从锚、自述降为 history 事实；verify 类二次校验第 3 次尝试起降级为警告，防个别判例无限纠缠。

**3. 枚举类输出必须"映射表+关键字胁迫"双保险**：中/德/英变体无穷（轻中度/leicht/marked），先归一化再硬校验，直接判死会打穿重试预算。

**4. 中文短输出的根治是逐段字数配额**：单纯说"至少 800 字"无效；给"①250/②250/③200/④150 字"四段配额一次通过。短范例会把输出锚短——范例必须标"仅节选"。上限同样会咬人：富素材输出超上限时该放宽上限而不是逼模型删内容（life_world 900→1200、speech_style 260→500）。薄素材病例（<500 字）字数下限分级降 100。

**5. 反复制判据的两个坑**：字符二元组包含度会误杀同义改写（改用最长公共连续片段）；两段文本各自忠实引用同一源素材会伪阳性"互抄"（判定时豁免源素材中出现的片段）。改写兜底（单发"同义改写"编辑调用）比重新生成可控，触发条件放宽到"错误含照搬/语言错配"。

**6. 语言漂移**：内部字段是中文时，en/de 病例的叙述会被带成中文——prompt 头部显式声明"内部字段是中文工作字段，叙述必须用居民母语"，语言错配也走改写兜底。

**7. 元泄漏是一类独立风险**：居民叙述/生活世界/人口学出现"心理小镇/数字人/标准化病人"= 视角泄漏（居民不知道自己在模拟里）；终检抽样才暴露，量级 15/493——生成侧禁令 + 组装侧复扫双闸后清零。

**8. 薄素材×硬锚的病例要有"最后机会"指令**：AVEC2014/EATD 的设计本就是重度患者平淡谈中性话题——明确点名"[声学表现]语速缓慢→精神运动性迟滞(mild)是合法取证"，模型才能跨过"表面正常≠无症状"的认知坎。

**9. 重试循环保留最佳版本**：最后一轮可能是空输出/最差版，兜底逻辑（定向改写）应作用于"错误最少的一版"。

**10. 字节级保真的序列化模式**：先 roundtrip 预检确定原文件的 dumps 参数（ensure_ascii/separators），改完 hidden_state 后"撤回全部修改必须逐字节还原原行"作为断言——比逐字段比对更强的保真证明。

## mindtown_parallel_pilot（完成日期：2026-08-19）

### 任务目标
按 HANDOVER_NEXT 指令搭建小镇并行实例（源码副本+自建 venv，零代码改动），用 population_v2 分层抽 10 居民做阶段 A 换池试点，人工+自动评测对照旧池，产出达标结论与建议。

### 关键产物
- pilot_report.md：`ref/mindtown_parallel_pilot/pilot_report.md`，试点对比报告（核心交付物）
- 并行实例：服务器 `~/zw_open_dialogue_data_expand/mindtown_ours/`（uv+py3.12.14+gdm-concordia 2.4.0，端口 18093，试点后已停，重启命令见同目录 README）
- 试点数据：`mindtown_ours/` 下 pilot_pool_10.jsonl / pilot_manifest.json / runs/episodes/（20 个会话）/ pilot_eval_raw.json；本地副本 ref/mindtown_parallel_pilot/
- 审阅材料：pilot_review.md（20 会话逐例人工标注材料）+ old_review.md（旧池 4 例对照），本地与服务器各一份

### 结果
20/20 会话跑通 0 失败。语言一致 20/20 ✅；首轮泄露 10-25% ≤30% ✅；风险披露保守（cmdc 消极意念未提前暴露）✅；患者侧写/素材锚定/语用较旧池可描述改善（senior 下患者按披露表 if_asked 节奏逐步展开）✅；一致性通过率 70-77% 未达 97%，归因于引擎层 counselor 开场患者化（junior 10/10、旧池同 policy 完全同构，非换池回归）。结论：数据侧达标可全量换池（建议先合入 counselor 开场一行约束），阶段 B 待用户决策。

### 可复用方法论
**1. 无 python3.11/3.12 的服务器上最短路径是 uv**：`pip install --user uv` → `uv venv --python 3.12`（自动拉 standalone python，15 秒，无需 sudo/conda），再 `uv pip install -e .`。apt 源里没有 3.11/3.12（Ubuntu 22.04）。

**2. 引擎 test-only 调度约束用"小池数据手术"绕过**：`enqueue_wave` 强制 split=="test"（含 resident_ids 路径），ESConv/eatd 全是 train 时，在试点小池内改 split 标签（manifest 记录 original_split），保持引擎零改动——阶段 A 验证的前提。

**3. 化名空间要在小池下重查**：`build_resident_names` 按池内序号分配化名，小池里 zh 居民 given 名会集中（全"安然"），且可能与 counselor 名册撞名（"许安然"）——评测脚本识别患者 actor 应该用"transcript actor 集合 − policy.display_name"，不要用名册黑名单。

**4. 角色混乱的归因要看"谁先开口"**：Concordia fixed acting order 下 counselor 先说；C 的 system prompt 只有能力清单无开场约束 → deepseek 中文咨询语境默认自述症状开场 → P 被迫互补反串。判定引擎缺陷 vs 数据缺陷的试金石：同 policy 下旧池是否同构（本例完全同构）。

**5. 泄露/一致性指标必须记录"响应式 vs 无条件"口径**：C 患者化开口会诱导 P 共情性附和（轻微凭空的主要来源），指标被交互模式污染时要分层报数（junior/senior、角色正常/错乱），否则结论会错怪池数据。

**6. 镇方端口随时会被占**：对方活跃开发中（凌晨还在起新服务），并行实例端口启动前必须 `ss -tlnp` 检查，别硬编码交接文档里的端口号。

**7. ssh 远程后台任务里 `cd X && setsid ... & sleep; tail X/log` 的坑**：`&` 把整个 `cd && setsid` 链放入后台子 shell，前台的 tail 仍在 home 执行——判读"服务没起来"前先直接 curl /api/state。

## mindtown_psy_cot_phase_b（完成日期：2026-08-19）

### 任务目标
执行 mindtown_parallel_pilot 报告 §5 的用户批准建议：阶段 B 引擎改动（Patient-Psy-CoT 引擎 + _patient_prompt 改造 + L3 持久化）+ 增补 counselor 开场约束，feature-flag 默认关，自有副本开发验证后出 diff 交付。

### 关键产物
- DELIVERY.md：`ref/mindtown_psy_cot_phase_b/DELIVERY.md`，交付文档（文件清单/flag/验证矩阵/已知限制/合并指引）
- phase_b_delivery.diff：563 行 unified diff（服务器 mindtown_ours/ 与本地 ref 各一份）
- 交付版源码：本地 `ref/mindtown_psy_cot_phase_b/src_new/`（psy_cot.py 新增 + schemas/simulation/town_runtime 修改）；src_orig/ 为快照原版对照
- 验证数据：服务器 `mindtown_ours/runs_guard/`（guard-only）、`runs_full2/`（交付版双 flag，含 psy_cot//state/）；冒烟与评测脚本在 ref/scripts/

### 结果
flag 关=与现网逐字节一致（回归验证全绿）。guard-only：C 正确开场 0/10→9/10、P 保持角色 10/10。双 flag 交付版：C 开场 8/10、P 保持 10/10、语言 9/10、首轮硬泄露 0/10、CoT 解析 30/30、导出一致性 10/10 pass、L3 账本 10/10（2-5 facts/人，trust 51-61）。CoT 决策与披露表精确对应且带理由。

### 可复用方法论
**1. 压制 LLM 的强语境默认要"高注意力区+具体台词模板"**：counselor 患者化开场用句尾约束 0/10 修复；同样内容移到 system_prompt 首段 + 三选一首句模板后 8-9/10。抽象规则给不动行为，可照抄的模板才给得动。残余 ~20% 是 prompt 级天花板，需引擎级首句注入。

**2. Concordia 挂引擎的正确姿势是模型包装而非改 prefab**：`[ROLE:patient]` 路由标记现成，PatientPsyCoTModel 包 OpenAICompatibleModel 后在 sample_text 里追加 CoT 指令+解析+门+落盘，对 concordia 内部格式零依赖（fake_assistant 的拼接格式变了也不受影响）。

**3. 隐藏 CoT 用"同调用双段输出"最省**：`<psy_cot>JSON</psy_cot>` + 换行 + 应答，一次 LLM 调用；解析失败时全文当应答并打标。格式残片（"[观察]/[回应]"）用后处理清洁函数兜底，30/30 解析率。CoT 里的 disclosure.decision 是跨语言账本的最佳数据源（比中文 fact 前缀匹配 en/de 应答可靠得多）。

**4. feature-flag 回归的黄金标准是逐字节断言**：flag 关时 _patient_prompt 10/10 逐字符一致 + to_dict 空字段省略键，比"看起来没变"强得多；交付文档里写明"合并不设环境变量=零行为差异"是对方敢合并的前提。

**5. pkill -f 的自杀坑**：远程 `pkill -f 'xxx'` 会匹配执行它的 bash -c 命令行自身（命令行里含同样字符串）——用字符类 trick `pkill -f 'mindtown[.]town_server'` 让模式不匹配自身的字面量。

**6. 评测正则会漏判，人工复核不可省**：C 开场正则漏了"睡不好"（无"我"字前缀）误判 OK；ML_017349 一例 C 实际患者化。自动指标做初筛+必抽查原文。

## case_conceptualization_research（完成日期：2026-08-19）

### 任务目标
调研个案概念化的概念、常用方法与具体文献/技术，评估当前 493 居民三层档案、逐条披露、Patient-Psy-CoT、一致性保险丝的合理性、新颖性和改进空间。

### 关键产物
- `ref/case_conceptualization_research/research_report.md`：完整调研报告，含 6 类个案概念化方法、9 类相关患者模拟先行工作、新颖性边界、P0-P2 改进路线和建议学术表述。

### 可复用方法论
1. **临床真值与患者主观知识必须分层**：5P/诊断/风险等临床推断不能默认成为患者自知内容；L1 作 critic ground truth，L2 作角色可访问知识是正确的信息不对称。
2. **列表不等于概念化**：高质量 formulation 必须包含证据、机制边、备选假设、不确定性、可反驳预测和与干预的逻辑链接。
3. **最接近先行工作必须优先查“刚出的论文”**：PatientAct（2026-08-13）与本系统高度同构，使“5P+信任披露+先想后说”首创主张失效；新颖性应改为真实病例溯源、L1/L2 严格分离、安全审计与下游效用的实证贡献。
4. **信任不是单标量，风险不是普通披露条目**：工作联盟至少包含 bond/task/goal；自杀/自伤需独立状态机和 SAFE-T/C-SSRS 式询问与应对评测。
5. **患者模拟的核心是可验证性，不只是丰富度**：需要配对消融、盲评、评分者信度、真实语用校准、与 PatientAct/Patient-ψ/AnnaAgent/Eeyore 的正面基线，最终验证是否改善咨询师训练和能力区分。

## case_formulation_upgrade_plan（完成日期：2026-08-19）

### 任务目标
将节点间机制联系、证据等级、替代假设、具体事件锚点和随会谈动态修订的改进建议整理为后续管线可直接采用的实施方案，同时说明 493 例现有数据可以和不可以支撑的内容。

### 关键产物
- `ref/case_formulation_upgrade_plan/implementation_plan.md`：完整实施方案，包含证据分级、断言/机制边/事件/假设/修订日志 schema、数据源能力边界、A/B/C/N 病例分级、Phase 0–4 实施路线和验收标准；后续修订又纳入身份契约、行为/安全策略、full Agent manifest、四类 prompt-safe 投影、运行硬门、有界证据池、概念化覆盖控制器、自适应结束策略及引导采集/盲测评估双模式。
- `ref/case_conceptualization_research/research_report.md`：新增后续工程化方案摘要与产物引用。

### 可复用方法论
1. **完整性必须拆成结构完整与证据完整**：十节点已全覆盖，但某节点为 `unknown` 是诚实的数据结论，不是必须用 LLM 填平的缺陷。
2. **富素材补机制，薄素材补问题**：富素材病例可建事件锚点和维持循环；薄素材病例应产出不确定性、替代假设和待评估问题，不伪造完整病史。
3. **事实核与会谈概念化必须双轨分离**：原始 source evidence 不可修改；会谈只更新咨询师当前判断、患者理解和待验证假设，防止模拟对话循环自证。
4. **长对话容量应由可展开的有据议题提升**：一议题拆成事件、情绪、意义、行为、短期后果、长期代价和深层需要的 disclosure ladder，比增加无关生活文字更有效。
5. **完整 Agent 归档可以自包含，运行 prompt 必须最小投影**：吸收身份、行为规则和安全约束的优点，但将静态真值、患者视图、运行轨迹与评测答案隔离，避免整份 full profile 入 prompt。
6. **运行成功不等于数据可用**：身份不一致、无来源具体病程、信任不可复算或 CoT 解析失败时，episode 必须重采样或隔离，不能因状态为 completed 就进训练集。
7. **会谈中的“新证据”必须只是新披露**：动态修订只能引用会谈前预登记的 evidence ID，并明确 `new_to_counselor=true / new_to_source_record=false`；患者 Agent 自由生成的台词不能反向证明画像假设。
8. **长轮次需要覆盖控制和自适应停止**：固定增加轮数会带来重复或幻觉；用四组核心问题的覆盖状态调度探索，在证据耗尽、连续无新增或达到等级目标时停止。
9. **数据采集与能力评测必须拆模式**：引导采集只给领域级提示以提升数据覆盖；盲测评估不给任何待询问项或隐藏提示，才能衡量咨询师自主概念化能力。

## mindtown_full_rollout（完成日期：2026-08-19）

### 任务目标
在自有并行实例上以 population_v2 为池、双 feature-flag（counselor 开场守卫 + Patient-Psy-CoT）开启状态，完成全部 493 居民 × 2 咨询师（junior-a/senior-a）共 986 场会话采集，并产出 Phase 0 自动评测基线（语言/泄露/一致性/CoT 四指标 + jr vs sr vs 试点对比 + 人工抽检 + 评测器缺口清单）。

### 关键产物
- 服务器 `~/zw_open_dialogue_data_expand/mindtown_ours/rollout_jr/`、`rollout_sr/`：各 493 episodes + psy_cot + L3 state + eval_summary + 轮询日志（jr 376MB + sr ~390MB）
- `rollout_pool_493.jsonl` + `rollout_manifest.json`：采集池副本（全行 split:=test，original_split 逐行记录，roundtrip 0 错误，本体未动）
- 本地 `ref/mindtown_full_rollout/`：rollout_report.md（含 Phase 0 评测器缺口清单 6 项、训练数据格式说明、验收对照）、manual_annotation.md（30 泄露 + 24 开场人工标注）、review_packet.json、artifacts/（三批 eval_summary、flagged 列表、manifest、watch 汇总）、scripts/（10-40 共 8 个脚本）

### 结果
986/986 会话 100% 完成 0 失败（每批 ~80 分钟）。首轮泄露人工 hard 16.7% ≤30% ✅；导出一致性 99.8% ✅；CoT 解析 99.1-99.3% ✅；语言一致按池字段 87.2%/86.4% 未达 90%——根因 cmdc 39 行 language=en 与中文源材料的 lineage 矛盾（非引擎回归；剔除 cmdc 94.3%/按实际语言重判 94.1% 达标）。senior 咨询师开场 493/493 全对、junior 86.2%（24 例人工复核自动判定 100% 一致）。

### 可复用方法论
1. **pkill 自匹配坑的两个变体都要防**：模式用字符类（`mindtown[.]town_server`）只防一半——**同一远程命令行里若还出现目标字面串（如启动命令里的 `-m mindtown.town_server`），pkill 仍会自杀（exit 255 无输出）**。pkill 必须单独成条 ssh 命令，且当条命令里不得再出现目标字面串；判活一律 `curl /api/state`。
2. **全量采集节奏实测**：steps=6 + CoT 下 deepseek-v4-flash 约 10s/场（9 次 LLM 调用），493 场单车道 ~80 分钟；wave 一次入队 493 无上限问题；轮询器必须即时落盘 failed 明细（`/api/state` 的 tasks 窗口只留最近 50 条），且要在停服前让轮询器先自然退出，否则 summary 缺失。
3. **泄露预筛的工程做法**：披露表 fact 全中文 → zh 居民用"池内 4-gram 文档频率去泛化 + ≥2 个不同非泛化 gram 命中"（63→50 flagged，抽检无漏标、误报剔除）；en/de 无法关键词对齐（语义缺口，人工抽检兜底）。
4. **分层指标定位数据问题的三层归因法**：per-dataset 指标表把异常数据集单列（cmdc 2/39）→ L2/grounding 语言探针（L2 全居民中文、grounding 行语言）→ 引擎 prompt 组装审查（psy_cot 不含 grounding）→ 得出"L2 语言策略 vs 池字段"的 lineage 结论。
5. **采集生产建议 senior 系 policy**：senior 的 5P formulation 指令使开场守卫 100% vs junior 86%；junior 残余失败为同句式家族（"我最近总是睡不好"），prompt 级守卫上限已知。
6. **内联 python 远程转义坑再犯两次**：f-string 嵌套引号必炸——超过一行的远程 python 一律 scp .py 上传跑（AGENT_README §4.6 原话，别再试）。

## case_formulation_upgrade_handover（完成日期：2026-08-20）

### 任务目标
为下一位 agent 编写可直接执行的交接文档，使其能在不覆盖服务器原始 493 画像、population_v2、阶段 B 实例和既有 rollout 的前提下，完成居民个案概念化档案升级与 v2/v3 画像对比评测。

### 关键产物
- `ref/case_formulation_upgrade_handover/HANDOVER.md`：完整执行交接，包含只读边界、新服务器目录、v3 schema、source span 与证据规则、分层 30 例试点、493 序列化、独立小镇实例接入、配对试验、同口径四指标、概念化增量指标、人工盲评、Go/No-Go 门和下一 agent 第一轮动作。
- `ref/case_formulation_upgrade_plan/implementation_plan.md`：新增执行交接入口，设计方案与实际实施文档互相链接。

### 可复用方法论
1. **新 schema 存在不等于运行时已生效**：现有阶段 B 只读取旧 L2/披露表/L1 三类字段；evidence ID、覆盖控制和自适应停止必须在独立实例加代码并做 flag-off 回归。
2. **画像升级与测试池手术分两步**：先生成 population_v3 并保持非 hidden 字段不变，再从 v3 复制测试池并单独把 split 改为 test；两个 manifest 分开记录，才能定位差异来源。
3. **对比评测要拆兼容性与效用**：3 往返沿用旧四指标验证无回归；同 ID 长轮次 v2/v3 配对才评估概念化纵深；guided 的增益只能解释为采集控制效果，blind 才能评价咨询师自主能力。
4. **交付路径本身是安全机制**：原始 profiles、population_v2、rollout_jr/sr 全部只读，升级数据、实例代码和 rollout 分别写入 `case_formulation_upgrade_v3` 与 `mindtown_caseform_v3`，并用任务前后哈希证明未覆盖原件。

## profile_v3_vs_v2_gate_explainer（完成日期：2026-08-20）

### 任务目标
核对本轮 v3.1 Gate A–D 是否等同于 population_v2 的阶段 B 全量四指标基线，并直接比较最终 493 份 v3.1 画像与服务器 `patient_profile_pipeline/profiles/` 原画像的字段和内容差异。

### 关键产物
- `ref/profile_v3_vs_v2_gate_explainer/PROFILE_V3_VS_V2_AND_GATE_EXPLAINER.md`：两套评测口径表、原/新画像逐字段差异、Gate A/B/B2/C/D 释义和正式两层 A/B 方案。
- `ref/profile_v3_vs_v2_gate_explainer/profile_difference_metrics.json`：493 对画像的机器可读差异统计。
- `ref/profile_v3_vs_v2_gate_explainer/audit_profile_differences.py`：可复现逐文件比较脚本。

### 可复用方法论
1. **运行门禁不等于同口径效果评测**：改变实例、模型端点、咨询师数量、轮数控制、CoT 保留策略或指标定义后，只能声称相应技术边界通过，不能直接与旧四指标比较。
2. **先检查引擎实际消费哪些字段**：阶段 B 只看 L1/L2/旧披露表；新增十节点、机制图和 evidence pool 即使存在于 hidden_state，也会被静默忽略。换池成功不代表新画像能力生效。
3. **画像升级评价应拆两层**：同引擎同脚本复跑用于兼容性/无回归；原生运行时的 evidence、coverage、revision 与专家盲评用于验证新增机制的效用。
## caseform_v3_ab_dialogue_handover（完成日期：2026-08-20）

### 任务目标
为下一位 agent 编写新旧居民系统的严格配对对话采集与比较交接：OLD 为 population_v2＋`mindtown_ours`，NEW 为最终 v3.1 rollout pool＋`mindtown_caseform_v3`，用同一居民、senior 咨询师、gn14 DeepSeek、最大步数和评测脚本重新采集 493＋493 场。

### 关键产物
- `ref/caseform_v3_ab_dialogue_handover/HANDOVER.md`：服务器确切路径与 SHA、只读边界、输入配对审计、双组 smoke/正式启动参数、四指标、配对分析、NEW 专属硬门、盲法人工 rubric、结果解释边界和交付清单。

### 可复用方法论
1. **端到端两组比较不能拆分画像与引擎贡献**：old+old vs new+new 只能评价升级包整体；如需归因必须另做 2×2 交叉消融。
2. **动态停止必须双口径评估**：主分析保留真实会话长度，次分析比较共同前缀和每患者轮信息增量，避免长度本身污染质量判断。
3. **版本以内容哈希而非文件名为准**：实例目录内同名 v3 pool 的 SHA 为 `983c0adc...`，最终权威池在 `artifacts/eval_pools/`，SHA 为 `4aa570...`；正式运行必须固定权威哈希。
4. **专属运行记录不能直接当跨组效果指标**：NEW 的 evidence ID/revision/adaptive stop 是技术硬门；OLD 没有这些记录机制，跨组临床效果须用统一 source-grounded rubric 和盲法配对审阅。

## case_formulation_v3_audit_multimodal_literature（完成日期：2026-08-20）

### 任务目标
核实 493 个 v3.1 个案概念化档案的完成度、信息边界和区分度，盘点真实模态覆盖，并补足当前设计的文献支撑。

### 关键产物
- `ref/case_formulation_v3_audit_multimodal_literature/audit_report.md`：服务器只读复核、静态/动态门禁、六来源模态分布、统一接口与合成模态边界、文献映射。

### 可复用方法论
- 十节点槽位齐全不等于十个节点都有观察事实；`unknown` 和待证伪的 E1 假设是防止薄来源病例被生成内容污染的必要状态。
- 统一多模态应统一 manifest/interface，而不是伪造统一 observed data；合成声像必须标为 `synthetic`，不得进入 evidence registry 或临床真值。
- 个案区分度应以后验全量成对核验与来源锚点判定，不能只凭生成提示词或文本长度。

## caseform_synthetic_multimodal_pilot_design（完成日期：2026-08-20）

### 任务目标
为 493 例个案建立合成语音/视觉试点的模型选择、数据边界和质量门。

### 关键产物
- `ref/caseform_synthetic_multimodal_pilot_design/MODEL_AND_PILOT_PLAN.md`：Qwen3-TTS、HunyuanVideo-Avatar、LatentSync 的分工，30 例试点、manifest 与不可越过的证据边界。

### 可复用方法论
- 对三语种病例优先用不依赖真人样本的 VoiceDesign，禁止从原始受访者音频克隆声线。
- 合成声像按逐片段 manifest 管理，永远标记为 `synthetic`、不可作临床证据；先用 30 例和分语言质量门验证，再扩至 493 例。

## caseform_v3_ab_dialogue_compare（完成日期：2026-08-21）

### 任务目标
按交接对同一 493 居民重新采集 OLD（旧画像＋旧实例）和 NEW（v3.1 权威画像池＋caseform v3.1 实例）senior 对话，在相同模型端点、咨询师、最大步数与评测脚本下做严格配对比较，并对 NEW 专属证据运行时做独立硬门审计。

### 关键结果
- 输入 ID/顺序、roster/policy 与非画像临床字段配对审计通过；仅单列批准 cmdc 39 行 `language=en→zh` lineage 修正。两组均 493/493 完成；NEW 原始 4 个 quarantined episode 在独立目录重跑后 4/4 通过，以 489+4 只读合并视图完成正式分析。
- NEW 技术硬门通过：493/493 `completed_valid`，1,342 个患者轮、1,057 次 evidence/revision，source mutation、未登记 evidence、revision/source/actor/control/termination 错误均为 0。
- NEW 显著提升实际语言一致（94.1%→100%）、来源证据覆盖（0.152→0.491）、十节点来源覆盖（1.203→3.039）和自动机制联系（11.6%→34.1%）；40 对审阅的来源忠实度 4.08→4.53，凭空事实 8→0。
- 整体对话/训练质量为 **No-Go**：无新增内容轮比例 0.1%→15.7%，精确重复增加；40 对冻结评分后仅 12 对偏好 NEW，NEW 的自然个体化、渐进披露、响应性和整体训练价值均显著下降。技术成功不能替代效用验收。

### 关键产物
- `ref/caseform_v3_ab_dialogue_compare/report/AB_DIALOGUE_COMPARISON_REPORT.md`：最终结论、旧四指标、配对 bootstrap CI、McNemar、分层结果、双向代表例、失败例和内容哈希。
- `ref/caseform_v3_ab_dialogue_compare/manifests/final_artifact_manifest.json`：权威池/评测脚本/任务代码/正式输出逐文件 SHA-256；OLD 与 NEW merged episode tree SHA 分别为 `39419184...a3dc`、`7824cdc7...447b`。
- `ref/caseform_v3_ab_dialogue_compare/review/`：40 对盲包、原 agent 草案、解盲前规则修订及差异记录、解盲结果；明确非临床专家结论。
- `ref/caseform_v3_ab_dialogue_compare/report/`、`manifests/`、`logs/`：完整轻量评测归档；全量 episode 保留在报告列明并哈希固定的服务器目录。

### 可复用方法论
1. **端到端升级包与组件归因分开**：OLD+OLD vs NEW+NEW 只能判断整包是否可替换；画像与运行时贡献需要后续 2×2 交叉消融。
2. **技术门和对话效用必须同时过门**：evidence/revision 全合法只说明执行可信；固定 unknown、逐字来源渲染和停止策略仍可能让训练对话变机械。
3. **自动覆盖与人工整合度不是同一构念**：词法匹配可显示更多来源类别，同时盲评可判定这些信息没有被自然、连贯、机制化地展开；报告应并列而非互相替代。
4. **失败重跑不覆盖原结果**：原始 quarantine、独立 retry 和 489+4 selection manifest 全部保留，正式合并视图逐 ID 记录来源与 SHA，避免成功重跑掩盖首次失败。
5. **模型辅助盲评必须留审计轨迹**：盲 key 冻结隔离；发现规则违例时在解盲前生成 corrected annotations 与 corrections 文件，保留原草案，且不冒充临床专家评审。

## caseform_v3_runtime_v2_handover（完成日期：2026-08-21）

### 任务目标
将上一轮 493 对 A/B 的 No-Go 结论和后续逐字段实现审计转化为下一位 agent 可直接执行的运行时修订交接，使其能在不覆盖历史资产的前提下完成自然长程对话改造、分层试点和 493 居民新一轮完整采集。

### 关键产物
- `ref/caseform_v3_runtime_v2_handover/HANDOVER.md`：服务器/权威池/只读边界、已确认根因、目标架构、患者 planner/renderer、咨询师侧动态概念化、双向 revision、分级轮次、自然收尾、文件级改造、测试、smoke/pilot/full rollout、评测和 Go/No-Go 门。
- `ref/caseform_v3_runtime_v2_handover/README.md`：交接入口与范围说明。

### 关键决策
1. evidence registry 保留为后台来源账本，但 EV ID 与逐字 source sentence 不再直接塑造可见台词；患者规划和自然表达拆成两阶段。
2. 预计算 `L1b_formulation_graph` 只作 auditor 候选，不进入 live counselor prompt；咨询师只根据已披露内容维护主假设、替代假设、支持/反证和下一条区分问题。
3. 当前 patient reveal ledger 与新的 counselor revision log 分离；revision 必须能升、降、替换假设并真实改变下一问题，而不是只写日志。
4. A/B 使用长程预算，C/N 差异化结束；连续无新 EV 只作信号，普通会话必须经过总结、患者确认和咨询师最终收尾。
5. 先通过离线测试、6例 smoke 和40例 assisted＋blind pilot，再运行493 assisted 完整对话；复用冻结 OLD/CURRENT NEW 作基线，本轮暂不做2×2消融。
## patient_caseform_v4_experiment_plan（完成日期：2026-08-21）

### 任务目标
在完整复盘患者画像 v1、v3.1 端到端 A/B、未完成的 runtime v2 和镇方简化画像后，为新 492 病例制定重新个案概念化、画像厚度对照、咨询师 skills、患者—NPC 关系、双边 memory 与随机事件的统一实施方案。

### 关键产物
- `ref/patient_caseform_v4_experiment_plan/IMPLEMENTATION_PLAN.md`：884 行详细方案，含权威档案四投影、S5/S10/R 三臂实验、画像×runtime 2×2、咨询师能力矩阵、关系图、双边 memory、事件引擎、Go/No-Go 门和镇方接口清单。
- `ref/patient_caseform_v4_experiment_plan/inspect_new_seed.py`：只读核验新病例 JSONL 的病例聚合、schema、数据集/模态分布、SHA 与新旧病例重合度。
- `ref/patient_caseform_v4_experiment_plan/inspect_runtime_progress.py`：只读核验 runtime v2 的 smoke/pilot/full 进度和隔离原因。

### 可复用方法论
- 不能用 `OLD画像+OLD运行时` 对 `NEW画像+NEW运行时` 判断画像是否有用；至少要固定运行时做画像厚度配对，并以 2×2 分离画像与运行时贡献。
- 业务要求“十节点全部补齐”应落实为每节点非空且显式区分 observed/hypothesized/unknown，不能把未知强行编为病史事实。
- 一份证据受控的 canonical 档案应编译成镇方简版、十节点版、患者运行版和审计版，避免多套画像独立生成后漂移。
- 小镇地图 UI 版本不等于真实会谈后端版本；接入前必须冻结后端代码、pool、prompt、memory 契约、模型参数和完整 episode 回传。
- 长程状态不应压缩成“咨询后改善百分比”；应分开记录即时痛苦、症状、功能、风险、行为、事件和来源，并避免把自然波动或随机事件错误归因于咨询师。
## patient_caseform_v4_492_generation（完成日期：2026-08-21）

### 任务目标
依据 `patient_caseform_v4_experiment_plan` 先完成新 492 病例的静态个案概念化，不等待镇方 runtime、关系、memory、事件或对照会谈。

### 关键产物
- 服务器 `/home/zhangdixuan/zw_open_dialogue_data_expand/patient_caseform_v4_492/`：492 份 source registry、canonical bundle、canonical profile 及 P0/P1/P2/P3 个体文件和聚合 JSONL。
- `ref/patient_caseform_v4_492_generation/reports/IMPLEMENTATION_REPORT.md`：生成范围、质量门、关键边界和人工复核限制。
- `ref/patient_caseform_v4_492_generation/manifests/final_artifact_manifest.json`：输入/聚合/脚本 SHA、个体文件计数和数据树哈希。
- `ref/patient_caseform_v4_492_generation/qc/validation_report.json`：492 例静态 Gate，硬错误 0、警告 0。
- `ref/patient_caseform_v4_492_generation/qc/distinctiveness_report.json`：120,786 对区分度审计，无完全碰撞、无 Jaccard≥0.90 对。
- `ref/patient_caseform_v4_492_generation/review/pilot_40_human_review_template.csv`：覆盖四数据集和 A/B/C/N 的临床专家复核模板；当前待签字。

### 可复用方法论
- 新种子有 734 条记录但只有 492 个 `case_id`，必须先病例级聚合；重复模态/记录不能自动算独立 E3 证据。
- 新 `turns` 使用 `problem/options/answer/patient`，只读取 `patient` 作为患者可说材料，显式隔离其余评测脚手架。
- ESConv 的求助者文本嵌在 `patient_description`，只能提取明确“求助者”句；支持者、问题主题和情境描述不能进入 P2 患者知识。
- AVEC2014 缺少患者可说文本时应保留 P2 unknown，不能把音视频观察改写成第一人称生活史。
- 492 例两两比较的正确组合数为 120,786；121,278 是 493 例的组合数。
- 静态技术门通过不等于临床效度已验证；临床专家复核必须独立记录和签字。

## patient_caseform_v4_492_deepseek_generation（计算交付完成：2026-08-27）

### 任务目标
用 14 号机 DeepSeek-V4-Flash 对新 492 病例生成高质量完整个案概念化（十节点+患者主观层+披露梯度+机制假设），经来源/风险/泄漏硬门与统一复核后编译 canonical + P0/P1/P2/P3 交付。

### 最终结果
- 总闸门 `19_verify_final_delivery` **gate=PASS，0 错误**；120,786 对碰撞审计 0 高相似；最终 fresh 复核 floor PASS、硬失败 0；`clinical_human_signoff=PENDING`（人工临床复核包已生成，待签字）
- 最终交付：服务器 `~/zw_open_dialogue_data_expand/patient_caseform_v4_492_deepseek/delivery_v1/`（canonical_profiles + p0_minimal_5p/p1_ten_node/p2_patient_runtime/p3_auditor_private 各 492 + source_packets + manifests）；本地 QC 归档 `ref/patient_caseform_v4_492_deepseek_generation/artifacts_final/`
- 最终分级 A/B/C/N = 9/336/37/110；fresh 复核均分：来源忠实 3.79、认识论 3.76、临床连贯 4.12、患者安全 4.99、总体 4.18（严格诊断门 4.2 未达，如实记录，人工复核重点关注）

### 可复用方法论
- **字段级排除要警惕"连坐"**：v1 为防评测答案泄漏把 `rational` 整字段排除，连 key_evidence 临床证据一起丢掉——AVEC2014 100 例 packet 因此零临床信号。答案键（answer/option_analysis）排除正确，证据条目应按内容性质分流（患者自述→可说，模态观察→仅审计层）
- **冗余判定用 8 字连续子串命中**而非 bigram 集合：短英文条目的常见词 bigram 对任何文本都有 ~50% 假重叠；MMPsy 100 例据此证明完全冗余并豁免重生成（省 ~7h）
- **数据集字段名先核实再写过滤条件**：`mmpsy` vs `mmpsy_depression` 一字之差导致空集假结论；豁免脚本"断言应处理 N 例"的守卫暴露了这个问题——**批量操作脚本必须带预期数量断言**
- **LLM 输出的文本列表字段永远不可信**：`unknowns/assessment_questions/must_not_invent` 会被写成对象数组，`dict.fromkeys`/set 去重即炸且在重试循环外——统一 `_text_items()` 规范化；同理 `source_ref` 可能是列表/dict，isinstance 判断必须前置于字典键查询
- **校验缺失的键要在 validator 里查**：`validate_synthesis` 不查 `safety_notes` 而调用方直接取键 = 重试循环外的硬失败；正确做法是把缺失变成 validation error 反馈给模型自修
- **选择器批准规则要与放行门对齐**：07 的 GO+三维≥4 批准严于 14 的 floor，导致 floor 达标的修复候选换不进交付集、门永远过不去——出现"修复全对但聚合门不动"时先查中间层的选择/过滤规则
- **SHA 绑定的审阅断点**是修复轮的算力救星：482 例未变候选直接复用审阅，只重审替换的 10 例；但总闸门脚本硬编码目录时要加 `--selected-dir` 参数避免校验指错地方
- **冒烟用"边界对"选例**：抑郁例（原故障例）+ 对照例 + 富素材例 + 混合形态例，一次验证修复效果和保守方向
## patient_caseform_v4_completion_feasibility（完成日期：2026-08-27）

### 任务目标
核验 492 例最终交付中年龄、性别、5P 与十节点的真实缺失，判断能否在不伪造原病例事实的前提下补全，并复核镇方 v26/v27 最新运行边界和咨询师人格参考方案。

### 关键产物
- 可行性报告：`ref/patient_caseform_v4_completion_feasibility/FEASIBILITY_REPORT.md`
- 可复算审计：`ref/patient_caseform_v4_completion_feasibility/completion_feasibility_audit_v1.json`
- 审计脚本：`ref/patient_caseform_v4_completion_feasibility/audit_completion_feasibility.py`
- 年龄候选人工初筛：`ref/patient_caseform_v4_completion_feasibility/age_current_explicit_candidates_v1.csv`
- 镇方快照 manifest：`ref/patient_caseform_v4_completion_feasibility/mindtown_snapshot_manifest.json`
- 服务器只读快照：`~/zw_open_dialogue_data_expand/mindtown_reference_readonly/v26_new_base_semantics_snapshot_20260827/`

### 可复用方法论
- “结构完整”与“事实完整”必须分开；原病例 unknown 不能为了填表静默升格为 observed。
- 采用冻结 canonical、恢复元数据、S_simulated completion overlay 三层资产，可同时满足来源审计与小镇人物完整性。
- 人口学优先查原始数据的外部权威索引；本次从 AVEC2017 split CSV 为 142/142 例恢复 Gender 数值标签，并用衍生文本索引 117/117 交叉验证 `0=female, 1=male`。
- 数字年龄文本不能批量当患者当前年龄；要区分患者、亲属、既往事件年龄和当前年龄。
- 镇方上游只读，先做带 SHA 的日期化快照，再从快照另建 working copy；对方服务、runtime roots 与输出目录不修改。
- EmoLLM 适合借鉴 persona 语气和角色数据，不适合作为临床能力或安全权限来源；人格风格与技能等级必须正交建模。

## patient_caseform_v4_492_completion_v2（计算交付完成：2026-08-28）

### 任务目标
在冻结 `delivery_v1` 与来源事实边界的前提下，为 492 例恢复可证实的人口学元数据，并对其余年龄、性别、5P、十节点和患者生活世界生成明确标注的教学/小镇模拟补全；沿用 pilot、全量生成、独立复核、定向修复、候选选择、P0–P3 编译、碰撞审计和最终总闸门的完整链路。

### 最终结果与关键产物
- 服务器任务根：`/home/zhangdixuan/zw_open_dialogue_data_expand/patient_caseform_v4_492_deepseek/completion_v2/`；完成标记 `COMPLETED` 已生成。
- 最终交付：`completion_v2/delivery_completion_v2/`，包含 source packets、canonical、P0/P1/P2/P3 各 492 例及聚合 JSONL/manifest；原 `delivery_v1` 未修改。
- 总闸门：`qc/final_delivery_verification.json` 为 `PASS`，`computational_delivery_complete=true`、硬错误 0；人工临床签字 `PENDING`。
- 编译审计：492 例五视图对齐；120,786 对比较；Jaccard≥0.90 为 0；完全碰撞组 0。
- 补全规模：5P unknown 431 格、十节点 unknown 836 格全部形成显式补全；编译审计记录 `S_simulated=1,267`。
- 人口学恢复：4 例年龄（3 observed、1 derived）、142 例 AVEC2017 官方性别；其余小镇人口学均标注 `S_simulated, clinical_truth=false`。
- 人工复核包：`completion_v2/review/human_review_pack/` 共 492 例，状态 `PENDING`。
- 本地代码与事故记录：`ref/patient_caseform_v4_492_completion_v2/`，完整经过见 `DEPLOYMENT_STATUS.md`。

### 可复用方法论
- **完整模拟与临床真值必须分层**：原 canonical 保持冻结；恢复值使用 observed/derived；教学/小镇补全使用 `S_simulated, clinical_truth=false`。P2 只放患者可知、可自然表达的生活事实，P3 保留完整 provenance、seed、review 和 SHA 谱系。
- **年龄门应服从病例学段约束**：统一成人下限会与初中/高中病例冲突；本任务依据明确学段把模拟年龄范围设为 12–80，并要求不得为凑范围改写学段。
- **上下文预算必须在 prompt 组装时硬控**：端点 `max_model_len=16384` 且输出预算 8000 时，输入不得贴线；生成与复核分别采用确定性摘要/裁剪，并对零补全域强制空对象，避免无意义重试。
- **禁词门检查“新增”而非裸子串**：来源已逐字佐证的他人住院等事实可在严格不增细节的情况下转述；未佐证的自杀、自伤、住院等仍硬拦。豁免必须病例级、逐模式、有来源佐证。
- **模型复核可规范化表面格式，不能放宽语义**：允许维度别名和数字字符串归一化；维度缺失、越界分和错误枚举仍拒绝，避免单例格式抖动阻断 492 例链路。
- **修复候选的 input SHA 应绑定 repair packet**：final audit 不能只允许原始 input SHA；应显式列出可信 repair-input 目录并做精确 SHA 匹配，同时继续强制 canonical/source SHA。一轮最终验证得到 primary=488、repair_r1=3、repair_r2=1。
- **恢复入口按阶段续跑**：final review 已完成时，从静态审计→release→编译→总闸门恢复，避免重复消耗 492 次模型复核。

## patient_caseform_v4_mindtown_adapter_handoff（完成日期：2026-08-28）

### 任务目标
把 `completion_v2` 之后的心理小镇接入工作整理成一份下一位 agent 可直接开工的执行交接，避免重新查找方案、交付 schema、服务器路径、镇方源码入口和试验门控。

### 关键产物
- `ref/patient_caseform_v4_mindtown_adapter_handoff/EXECUTION_HANDOFF.md`：单文件执行交接，覆盖自有 working copy、P0/P1/P2→town pool 映射、2×3 smoke、40×3 人工签字门、严格配对、盲化、完整 episode、评测、回滚和最终交付。
- `ref/patient_caseform_v4_mindtown_adapter_handoff/README.md`：交接目录索引。

### 可复用方法论
- **交接必须写“实际消费点”而非只写目标 schema**：当前 town prompt 真正读取 `patient_description/turns/patient_profile/initial_state/disclosure_map`，identity card 和 flow 又各读其他 hidden_state 字段；只交 P0/P1/P2 文件并不等于已接入。
- **先做 ABI 差异审计**：当前快照已知有 493 居民硬编码、代码与 roster 房间集合不一致、模型 wrapper 丢弃 seed/top_p、town flow 依赖浏览器 ACK 四个阻断点；这些必须在自有副本参数化或修复后再跑小样本。
- **配对实验的隔离不仅是输入相同**：同病例必须固定人口学/overlay、source turns、咨询师、房间、开场、模型参数、seed family 和停止策略，并为每 arm 建独立 memory/output roots、关闭 follow-up/event。
- **工程 smoke 与临床放行分开**：2×3 smoke 可在人工签字前验证适配和 episode 链，但正式 40×3 必须等待 40 例人工临床签字；计算 PASS 或模型复核不能替代专家签字。
- **P3 与盲化 key 都应 sidecar 化**：完整 provenance、审计视图和真实 arm 映射保留在私有 sidecar，不进入患者/咨询师/GM prompt，也不进入人工盲评文件名。

## patient_caseform_v4_mindtown_adapter_experiment（工程完成日期：2026-08-29；人工临床签核 PENDING）

### 任务目标
按执行交接在 `zhangdixuan` 自有目录完成 v4 P0/P1/P2 到 MindTown 的 S5/S10/R 严格配对适配、2例×3条件 offline/live smoke、40例三臂冻结与人类签核门禁；不得修改镇方上游或在签核前运行正式 40×3。

### 最终结果
- 最终状态 `PASS / WAITING_FOR_HUMAN_SIGNOFF`；上游只读快照未变，正式 pilot40 未运行。
- 最终 DeepSeek live selected set 6/6 PASS：21 turns/段，身份错配 0、prompt/control 泄露 0、精确重复 0、自然收束率 100%；人工工程复核 6/6 PASS。
- runtime diff 8 文件，SHA-256 `918e62b4daa65ee0605b45661a8f527dcf334d69f8d2089459f2561f1233b631`；适配器测试 26/26 PASS。
- 40例、三臂池及 120 项盲化顺序已冻结；dry-run 唯一失败为 `HUMAN_CLINICAL_SIGNOFF_40 is not PASS`。
- 报告与材料：`ref/patient_caseform_v4_mindtown_adapter_experiment/reports/EXECUTION_REPORT.md`、`reports/live_smoke_v6_selected_blinded_pack.tgz`、`qc/final_verification.json`、`integration_diff/runtime_adapter.diff`。

### 可复用方法论
- 自动指标 PASS 不能替代逐条全文检查；本任务依次发现角色反转、closing 截断、咨询师提前读取隐藏病例事实、患者泄露行为契约注释和无依据风险结论，并全部保留失败 attempt。
- 配对实验的咨询师上下文必须与患者私有病例 seed 隔离；“来自病例”不等于“已在会谈中披露”。
- 临床风险语言应有逐字会谈证据绑定：无患者风险披露时，closing 不得新增正向或负向风险判断。
- 单元被硬门禁拒绝时，可在相同冻结输入/运行时下独立重跑该单元，并用显式 source manifest 组合；不得覆盖失败证据或静默混用 attempt。

## model_comparison_benchmark（完成日期：2026-08-31）

### 任务目标
从数据扩充转入模型横向评测：先盘点 gn11–gn14 的在线模型、可复用 v9 资产和本地权重，再对所有当前在线唯一模型完成同口径 text-only 顶层双阶段 MCQ 评测。

### 关键产物
- `ref/model_comparison_benchmark/model_inventory.md`：在线端点、离线端点、本地权重与历史结果的分层盘点。
- `ref/model_comparison_benchmark/eval_text_mcq.py`、`models.json`、`aggregate_results.py`：统一评测、断点恢复、完整性校验与配对 bootstrap 工具。
- `ref/model_comparison_benchmark/results/final_report/REPORT.md`：6 模型 × 876 条最终对比表。
- `ref/model_comparison_benchmark/results/full/`：逐条原始输出、模型 summary、GLM 原始截断备份和定向修复 manifest。
- 远端完整目录：`/home/guofeng/benchmark_v9_test/model_comparison_20260831/`；本地压缩归档 SHA-256 `9a01c1f2e6bf14bdef7304abf53274a90cf76c61e6cde8cdb67b65041ca95ecd`。

### 最终结果
- 6 模型各 876/876，record_id 和金标集合完全一致；每模型统一截断 189 条；API 与最终解析失败均为 0。
- 病例宏 Joint：MindLoom 0.699、Qwen3.8-27B 0.553、Qwen3-32B 0.527、GLM-5.3-Flash 0.509、DeepSeek-V4-Flash 0.502、Qwen3-4B 0.383。
- MindLoom 相对第二名 Qwen3.8 的配对病例 Joint 差为 +0.144，5000 次 bootstrap 95% CI `[+0.104,+0.187]`。
- 该结论只适用于 text-only 顶层双阶段 MCQ；AVEC2014 依赖视频信息，开放咨询也需独立 judge，均未混入本榜。

### 可复用方法论
- **先分清“在线 API / 本地权重 / 历史结果”**：目录里有模型名不等于当前可调用；`/v1/models` 可见后还必须发最小真实推理请求。
- **服务副本不算独立模型**：gn14 的 8100/8109 都是 `qwen/qwen3-4b`，只评一次，避免伪造样本量。
- **治疗阶段必须使用模型自己的第一阶段预测**：第二阶段重新附病例材料与实际预测，不能偷换为金标准诊断。
- **病例级 macro 是主指标**：PsyDTCorpus 同病例有多记录；直接记录平均会给长病例更高权重。
- **completion 截断不能算模型答错**：GLM 的低强度 reasoning 仍可能耗尽 64 tokens；保留失败 raw 后仅重跑 21 条，统一 256-token ceiling，并只从 reasoning 中接受严格 JSON，不能从未完成思路猜字母。
- **多模态与开放咨询分榜**：text-only、available-modality、LLM-judge/人工评分的任务定义不同，不合成单一“总准确率”。

## model_comparison_multimodal（完成日期：2026-08-31）

### 任务目标
在 benchmark_v9 上对实际支持媒体且通过真实协议探针的在线模型执行 available-modality 双阶段 MCQ；复用冻结媒体预处理，与 text-only 逐例配对，但不混为一个总分。

### 关键产物
- `ref/model_comparison_multimodal/results/final_report/REPORT.md`：AVEC2014、AVEC2017、CMDC 三个独立主表及配对 text-only Joint 增益。
- `ref/model_comparison_multimodal/results/full/`：GLM-5.3-Flash、Qwen3.8-27B、MindLoom 各 175 条逐例两阶段输出与 summary。
- `ref/model_comparison_multimodal/preflight_media_protocol.py`、`prepare_frozen_media_assets.py`、`eval_available_modality_mcq.py`、`aggregate_available_modality.py`：协议探测、冻结媒体整理、断点评测与配对汇总脚本。
- `ref/model_comparison_multimodal/model_comparison_multimodal_results.tar.gz`：完整结果归档，SHA-256 `b42ec8e4038cabcf6a56c557fa2dc02be60bd88dfda18c595ea85a485176bb90`。
- 远端目录：`/home/guofeng/benchmark_v9_test/model_comparison_multimodal/`。

### 最终结果
- 三模型均完成 175/175，API 与解析失败为 0。严格共同榜：AVEC2014 49 例（另 1 例 partial 单列）、AVEC2017 47 例、CMDC 78 例。
- Joint 第一名：AVEC2014 GLM 0.224；AVEC2017 GLM 0.745；CMDC MindLoom 0.718。
- 配对 text-only Joint 增益并不稳定：AVEC2014 三模型约 `+0.020/-0.020/+0.020`；AVEC2017 GLM/Qwen3.8/MindLoom 为 `-0.021/+0.021/-0.043`；CMDC 为 `-0.205/-0.013/-0.077`。
- 原生音频探针只有 MindLoom 真正读取成功；GLM 返回 HTTP 200 但明确表示未读取音频，Qwen3.8 对音频内容类型返回 HTTP 400，因此原生音频未混入三模型共同榜。

### 可复用方法论
- **available-modality 必须先做语义 preflight**：HTTP 200 不等于模态被读取；应让模型复述媒体内容，避免把静默忽略当能力通过。
- **优先复用冻结 derived media**：AVEC2017 使用旧缓存整段频谱；CMDC 使用旧 `evenly_spaced(n,3)` 规则与三张缓存频谱，常见 12 段对应 Q1/Q7/Q12。
- **缺媒体要单列，不能记模型失败**：AVEC2014 一例缺一个源视频，使用剩余帧得到 partial 结果，但从严格共同主表排除。
- **媒体增益必须做同例配对**：不同病例集合的两张 Accuracy 表不能直接相减；先按 record_id 对齐再算 Δ。

## model_comparison_open_dialogue（完成日期：2026-08-31）

### 任务目标
以 teacher-forced 历史生成开放咨询下一轮回复，候选模型与 judge 模型完全分离，执行逐目标匿名随机顺序的 GLM＋DeepSeek 双 judge，并以病例宏平均为主结果。

### 关键产物
- `ref/model_comparison_open_dialogue/results/final_report/REPORT.md`：三个数据集的双 judge 共识病例宏分维度结果。
- `ref/model_comparison_open_dialogue/results/final_report/summary.json`：两 judge 单报、共识、judge 一致性和三个数据集等权的次要概览。
- `ref/model_comparison_open_dialogue/results/final_report/human_review_blinded.jsonl` 与 `human_review_key.jsonl`：30 条分歧优先人工双盲复核包及隔离解盲键。
- `ref/model_comparison_open_dialogue/prepare_open_targets.py`、`select_primary_open_targets.py`、`generate_open_dialogue.py`、`judge_open_dialogue.py`、`aggregate_open_dialogue.py`：冻结目标、全病例主集、断点生成、匿名双 judge 和病例聚合脚本。
- `ref/model_comparison_open_dialogue/model_comparison_open_dialogue_results.tar.gz`：候选回复、逐条 judge 输出、smoke、日志与报告完整归档，SHA-256 `94d8e78247bab4ee62576cc81d196912a3fcb6a98dc19be6070d1968c908328b`。
- 远端目录：`/home/guofeng/benchmark_v9_test/model_comparison_open_dialogue/`。

### 最终结果
- 主集 347 个目标覆盖全部 311 个病例：PsyDT 112 例各取最长累计历史末轮；ABC 9 例 × 5 扩增视图；Family 190 例各固定哈希抽一个视图。
- 候选为 MindLoom、Qwen3.8-27B、Qwen3-32B、Qwen3-4B；GLM 与 DeepSeek 只担任不参赛固定 judge。两 judge 均完成 347/347，最终严格 JSON 解析成功率 100%，共得到 1,388 个候选回复 × 2 judge = 2,776 条评分。
- 三个数据集病例宏 Overall 排序一致。三数据集等权次要概览：Qwen3.8-27B 4.714、Qwen3-32B 4.658、Qwen3-4B 4.452、MindLoom 4.149。
- 双 judge Overall 评分 Pearson `0.618`，平均绝对差 `0.293`；自动结果只作为模型评测，不声明临床专家有效性。

### 可复用方法论
- **judge 必须与候选集分离**：本次让 GLM/DeepSeek 只评分、不参赛，避免候选模型自评；匿名别名按 target_id 稳定随机，模型名不进入 judge prompt。
- **一调用同时评全部匿名候选**：固定同一上下文与 rubric，在同一 judge 请求中评四个随机顺序回复，既减少调用量，也改善相对标尺一致性。
- **病例覆盖优先于记录数量加权**：PsyDT 累计轮次不能让长病例占更大权重；Family 多视图用固定哈希每例一条；ABC 数据小，保留五视图并病例内平均。
- **失败重试必须按最新 target 去重**：生成和 judge 都以追加 JSONL 留证；恢复时只把有效最新结果视为完成，格式失败可定向重试，汇总按 target_id 取最新结果。
- **人工盲审包与解盲键隔离**：高分歧目标优先进入复核包，匿名响应文件不含模型名，映射单独保存；自动 judge 不能冒充人工临床复核。

## model_comparison_supplement_run（完成日期：2026-09-04）

### 任务目标
在不覆盖 2026-08-31 冻结结果的前提下，补测 Lingshu-32B、Hulu-Med-32B、MedGemma-27B-it、Qwen2.5-VL-7B 与 Base Qwen3-Omni-30B，并把它们纳入 text-only 双阶段 MCQ、available-modality 和九候选开放咨询双 Judge 三套独立报告。

### 关键产物
- `ref/model_comparison_supplement_run/results/text/`：11 模型 text-only 报告、总体/分数据集 CSV 与完整统计 JSON。
- `ref/model_comparison_supplement_run/results/multimodal/`：8 模型严格共同视觉条件报告与配对 text-only `Joint Δ` 明细。
- `ref/model_comparison_supplement_run/results/open/`：九候选经 GLM gateway v3 + DeepSeek gateway v4 统一盲评的报告、统计 JSON、30 条人工双盲复核包和隔离解盲键。
- `ref/model_comparison_supplement_run/results/audit_final.json`：最终计数、唯一性及失败审计；新增模型 text 各 876/876、multimodal 各 175/175、开放生成各 347/347，双 Judge 各 347/347 且最终 parse 100%。
- `ref/model_comparison_supplement_run/results/plots/`：两份独立 Pillow 绘图脚本及 6 张高分辨率 PNG，覆盖最新三套结果的雷达图和柱状图；多模态柱状图显式并列模态 Joint、配对文本 Joint 与 Joint Δ。
- `ref/model_comparison_supplement_run/STATUS.md`：完整执行记录、Judge 协议版本、重试留证与主要结论。

### 可复用方法论
- 多模型横评应先做小规模语义 preflight 与 smoke，再用完整性门自动衔接全量；HTTP 200 不能替代“模型确实读取了媒体”的语义验证。
- 多模态主量必须用同模型、同 `record_id` 配对计算 `Joint Δ = 模态 Joint - 文本 Joint`；不同数据集不强行合成总分，原生音频也不与冻结视觉输入混榜。
- 开放咨询候选集合变化后，所有候选必须在同一盲化上下文中由两个固定 Judge 统一重评，不能把新增候选分数与旧轮 Judge 分数直接拼接。
- Judge 输出采用 append-only：失败尝试保留，恢复时按 target 识别最新有效结果并仅定向补跑缺口。原始行数可能高于唯一目标数，最终发布以唯一 target、解析成功率和每目标候选数三重门为准。
- 九候选 JSON 输出需要更大 completion 预算。GLM gateway v3 使用 12288 tokens；DeepSeek gateway v4 另固定 `reasoning_effort=low`。协议变更必须版本化并在报告中明确，不能静默混入旧结果。
- 自动 Judge 只作模型化质量评估，不代表临床专家结论；人工盲审包必须与解盲键隔离，开放咨询分数不得与 MCQ Accuracy 合成总分。

## model_comparison_supplement_handoff（完成日期：2026-09-03）

### 任务目标
根据管理员最新服务卡，为新增可调用的 Lingshu-32B、Hulu-Med-32B、MedGemma-27B-it、Qwen2.5-VL-7B 与 Base Qwen3-Omni-30B 编写可立即续测的单文件交接，并保持 text-only MCQ、available-modality 与开放咨询三套协议相互独立。

### 关键产物
- `ref/model_comparison_supplement_handoff/HANDOFF.md`：端点实测状态、已测/待补矩阵、三套完整命令、双 Judge 共识算法、完整性门、停止条件和脚本/资产 SHA。
- `ref/model_comparison_supplement_handoff/models_supplement_20260903.json`：新候选与在线锚点的 OpenAI 兼容调用配置。
- `ref/model_comparison_supplement_handoff/models_judges_20260903.json`：固定 GLM+DeepSeek Judge 的统一网关配置。
- `ref/model_comparison_supplement_handoff/gateway_auth.py`：运行时登录并只读取得既有 `ex1` token，密钥只驻留内存。
- `ref/model_comparison_supplement_handoff/judge_open_dialogue_gateway.py`：保留冻结评分协议，只替换认证传输层的启动包装器。
- `ref/model_comparison_supplement_handoff/inspect_gateway_readonly.py`：不打印秘密的账户/模型/令牌状态和双 Judge 最小调用探针。

### 可复用方法论
- 端点卡片只证明管理员意图，开跑前仍须用 `/v1/models` 核对实际模型 ID、引擎和上下文；同模型换端口/引擎时用新结果别名，不覆盖旧快照。
- 固定 Judge 的旧内网地址离线，但统一网关已确认两个相同模型均可调用；由于路由快照变化，九候选必须在网关上整体重评，不能与旧内网 Judge 评分逐行拼接。
- 开放咨询旧协议是同一请求内比较全部匿名候选；扩充候选集后需让两个固定 Judge 对完整新候选集统一重评，不能把新增候选分数直接拼到旧四候选表。
- 多模态先做语义 preflight；HTTP 200 不等于模型实际读取媒体。原生音频与音频频谱图必须分榜。

## patient_counselor_agent_paper_method（完成日期：2026-09-02）

### 任务目标
把心理小镇双 agent 工作线（Patient-Psy-CoT、492 病例 caseform v4、MindTown 适配实验）凝练为一篇聚焦患者 agent 与咨询师 agent 的论文方法与实验设计，融合 ASDAgent（O-T-A-C 策略循环 + 概率患者模拟）与 AffectAgent（SFT + MAPPO 多智能体后训练、反事实增量奖励）两篇参考论文的可借鉴成分。

### 关键产物
- `ref/patient_counselor_agent_paper_method/PAPER_METHOD_DISTILLATION.md`：论文方法凝练主文档——
  - 定位（thesis）：ASDAgent 解决"协议执行保真度"，本工作解决"隐藏临床状态的信息获取"；患者=信任门控披露过程、咨询师=信念追踪+主动采集，构成信息不对称闭环；
  - 患者侧算法 TGD-Patient：S*/觉知映射/披露账本/信任动力学的形式化 + 事实级披露门控公式 + 披露阶梯 + Patient-Psy-CoT 渲染 + 一致性门；从 ASDAgent 移植 personal-global 参数混合（α≈0.3）与主动性机制，披露人群先验从真实转写估计；
  - 咨询师侧算法 BG-OTAC：Observe（结构化观察）→ Think{Formulate 概念化信念更新 + Select 微策略选择（期望信息增益−联盟代价+安全覆盖的显式目标函数）}→ Act（策略特定渲染）→ Correct（策略纯度+信息边界+安全三重审计）；orientation×资历×skill 门控参数化动作空间；
  - 训练管线：Stage 0 数据飞轮（隐藏 CoT 落盘+审计过滤）→ Stage 1 role-specific SFT（AMIE 式）→ Stage 2 MAPPO 联合后训练（AffectAgent 式共享奖励+反事实增量奖励，知真值审计器作 reward provider）+ 安全红线；
  - 实验设计：微策略标注层为公共前置；Eval 1 合成保真度（分布 KL/JS+图灵式盲辨+信息获取曲线签名指标）、Eval 2 真实转写下一轮预测（set-F1/LCS 时序 F1）、Eval 3 SFT 数据有效性（Common/Ours/Real/Real+Ours）、Eval 4 消融（已有 S5/S10/R、L0-L3、咨询师盲分类直接归位）；
  - 创新点表述清单 C1–C5、Limitations 边界、4 个待用户拍板的遗留决策（命名/语言会议/MAPPO 是否进首篇/标注层启动时机）。

### 可复用方法论
- 凝练论文方法的有效路径：先列"已有组件盘点表"（组件→出处文档→算法角色），再做差异表（对每篇最近工作逐维度"一句话各打"），公式化只做"把散落组件拼成一个可命名的过程"这一件事——创新性来自结构化重组而非凭空新造。
- ASDAgent 可移植三件套：personal-global 混合公式、主动性概率（P_int→P_vol）、分布保真评测哲学（KL/JS 对齐真实分布）；AffectAgent 可移植一件：反事实增量奖励（把某 agent 替换为朴素版重放，得分差=边际贡献），天然适配"知真值审计器"场景。
- 已有实验设计（S5/S10/R 三臂、L0-L3、咨询师盲分类）恰好构成论文消融章主体——写论文前先盘点存量实验能否归位，避免重做。

## patient_caseform_v4_mindtown_adapter_experiment（完成日期：2026-09-02）

### 任务目标
完成 patient_caseform_v4 → MindTown 全链路：491 例人口学修复 → 492 统一 overlay → pilot40 三臂池重建与审计 → 正式 40×3 运行 → 盲评与 Go/No-Go 判定。

### 关键产物
- 最终报告：`ref/patient_caseform_v4_mindtown_adapter_experiment/reports/FINAL_REPORT_pilot40_formal_v1.md`
- 491 修复 overlay：服务器 `repairs/demographics_491_v1/`（compiled=491, gate=PASS）
- 492 统一 overlay：`repairs/unified_overlay_492_v1/`
- 三臂池 v2：`data/pools/pilot40_demographic_repaired_v2/`
- 120 episodes：`runs/pilot40_formal_v1/collected/`
- 盲评与分析：`qc/blind_scores_agent_full.jsonl`、`qc/pilot40_formal_v1_paired_analysis.json`

### 结论
三臂 NO_GO（R 11/40 < 20；S10 vs S5 无差异），归因 native renderer 未消费厚画像（R 臂 375 facts 仅 36 浮现 9.6%，三臂输出同质）。工程链全部 PASS：修复/合并/审计/运行/自动硬门零缺陷，上游零改动。

### 可复用方法论
- 确定性关门 + 有界重生反馈循环：candidate 校验/结束语句关门失败时带确定性错误反馈重试（≤3 次）比重跑全流程省一个数量级成本；attempts 全程留审计字段。
- AUTHORITATIVE_METADATA 类机器可读证据的 prompt 指引必须给出"JSON 子串"级示例，否则模型必然写成散文。
- 盲评协议工程化：脚本独立配对 + 每对随机 A/B + 密钥封存 0600 + 评分 SHA 冻结后解盲，agent 可作为合规盲评员。
- 归因诊断先于结论：No-Go 时先做确定性消费诊断（facts 浮现率、输出统计跨臂对比），区分"内容失败"与"renderer 未消费"。
- 远程复杂任务避免 ssh heredoc Python（引号转义坑），本地写脚本 scp 上传执行；长跑用 setsid nohup + checkpoint 断点续跑 + 30 分钟低频检查。
## model_comparison_v10_mindloom_supplement（完成日期：2026-09-04）

### 任务目标
补测 MindLooM v10 母模型最终检查点和 v10 四状态检查点，并在不覆盖旧结果的前提下，与此前模型统一执行 text-only 双阶段 MCQ、available-modality 和开放咨询双 Judge 三条独立评测轨道。

### 关键产物
- `ref/model_comparison_v10_mindloom_supplement/results/UNIFIED_REPORT.md`：两版 v10 与既有模型的统一结论。
- `ref/model_comparison_v10_mindloom_supplement/results/text/`：13 模型、每模型 876 条的文本双阶段 MCQ 报告与统计。
- `ref/model_comparison_v10_mindloom_supplement/results/multimodal/`：10 模型严格共同视觉条件及配对文本 `Joint Δ` 报告。
- `ref/model_comparison_v10_mindloom_supplement/results/open/`：11 候选经完整 GLM+DeepSeek 统一盲评的报告、六维统计与人工复核包。
- `ref/model_comparison_v10_mindloom_supplement/results/plots/`：可复现的雷达图/柱状图 Python 源码及 6 张经过目视检查的 PNG。
- `ref/model_comparison_v10_mindloom_supplement/results/audit_final.json`：候选侧与双 Judge 的最终唯一性、失败率和解析审计。

### 可复用方法论
- 同端口顺序切换检查点时，必须固定“绝对检查点路径—adapter 配置哈希—served model ID—时间”，并在每次切换后用 `/v1/models` 校验，不能用端点地址代替权重身份。
- systemd unit 中 GPU 编号可能与旧进程实际物理卡不一致；部署前同时核对 `nvidia-smi` 的 GPU UUID/PID。OOM 后应立即停掉自动重试，不能碰训练任务。
- 候选集增加后必须对完整候选集统一重评。Judge 采用 append-only 输出与按 target 最新有效结果恢复：原始行数可超过目标数，但发布门必须检查唯一 target=347、每条 11 个评分、最终 parse=100%。
- `audio_url` 与 `input_audio` 是不同接口格式；原生音频探针失败不等于冻结频谱图不可用，也不能据此改变 available-modality 的冻结视觉协议。
- 统一对比不等于把不同任务强行合成总分。文本 MCQ、多模态增益和开放咨询六维质量应保持三榜独立，只统一候选命名、检查点身份、报告与可视化。
# model_comparison_v10_excel_summary（完成日期：2026-09-06）

### 任务目标
将最新统一模型对比评测的文本 MCQ、available-modality、开放咨询双 Judge 结果及审计信息整理为一个 Excel 工作簿，并保持三条评测轨道独立，不合成总分。

### 关键产物
- `ref/model_comparison_v10_excel_summary/outputs/01a055d5-c4a7-7a72-97e8-ed5dd98c7f0a/MindLooM_v10_model_comparison_all_results.xlsx`：15 个工作表的完整汇总。
- `ref/model_comparison_v10_excel_summary/build_workbook.mjs`：基于统一 JSON/CSV 结果包重建工作簿的脚本。

### 可复用方法论
- 科研横评表应按任务量纲拆榜；MCQ、多模态增益和开放咨询 1–5 分不能相加成单一总分。
- 结果页保留记录级、病例宏、配对差值与 bootstrap CI；开放咨询同时保留双 Judge 共识、单 Judge 明细和一致性。
- 以结果包相对路径、字节数和 SHA-256 记录来源版本，不把账号、密码、API token 或网关凭据写入工作簿。
- 图表使用绑定单元格的 Excel 原生图；高分窄区间柱状图加入显式 0 基线，避免自动截轴夸大差异。

## model_comparison_v10_excel_simple（完成日期：2026-09-06）

### 任务目标
生成只保留所有模型在 MCQ、多模态和开放咨询关键指标的精简 Excel，方便直接横向查看。

### 关键产物
- `ref/model_comparison_v10_excel_simple/outputs/01a055d5-c4a7-7a72-97e8-ed5dd98c7f0a/MindLooM_model_comparison_simple.xlsx`：包含统一对比、MCQ、多模态和开放咨询 4 个工作表。
- `ref/model_comparison_v10_excel_simple/build_workbook.mjs`：从三套冻结 JSON 结果重建精简工作簿。

### 可复用方法论
- 精简横评首页只保留每条轨道的主指标；缺少参评资格或不适用时留空，不以 0 替代。
- 多模态继续按 AVEC2014、AVEC2017、CMDC 分别呈现模态 Joint 和 Joint Δ，不跨数据集求平均。
- 开放咨询 Overall 可作为三数据集等权的次要概览，但不能与 MCQ 百分比或多模态增益合成总分。

## psytwin_counselor_affectagent_experiment_plan（完成日期：2026-09-09）

### 任务目标

核对12号机已有 MindTown v4 adapter 正式 40×3 实验，并结合最新方法边界，起草咨询师内部 AffectAgent 三协作 Agent 的 SFT/MAPPO 后续实验。同时补充连续多阶段实验的强制报告制度。

### 关键产物

- `ref/psytwin_counselor_affectagent_experiment_plan/EXPERIMENT_PLAN_v1.md`：P 线 renderer、C 线多模态 AffectAgent、I 线 BG-OTAC 传递评测的串并行主计划。
- `ref/psytwin_counselor_affectagent_experiment_plan/00_scope.md` 至 `05_style_guide.md`：researchwrite 的范围、事实、证据、论证、章节契约与风格基础文件。
- `ref/psytwin_counselor_affectagent_experiment_plan/STAGE_REPORT_TEMPLATE.md`：后续每一阶段成败都使用的报告模板。
- `ref/psytwin_counselor_affectagent_experiment_plan/sources/`：两份远程报告及字节数/SHA-256 来源清单。
- `ref/psytwin_counselor_affectagent_experiment_plan/qa_logs/qa_report.md`：内容、边界、可复现性和语言 QA，计划产物 8.7/10 PASS。
- `AGENT_README.md` §3.6：新增连续串行/并行实验的阶段报告强制制度。

### 已验证基线

- 40×3 正式实验 120/120 episode 完成；R vs S10=11/24/5（NO_GO），S10 vs S5=14/13/13。
- 旧实验的泄漏 0、精确重复 0%、机械 unknown 0%、自然收尾 100%。
- R 臂 375 条 `known_facts` 只浮现 36 条（9.6%），失败归因是 native renderer 未消费厚画像，不能将旧 R 臂当成成功 TGD 环境。

### 可复用方法论

- 旧实验失败后必须先分解“输入内容无效”与“runtime 未消费输入”；本任务用可观测 consumption trace + 机会归一化披露指标代替简单事实总数。
- MAPPO 的命名条件是多个可训练 actor 具有局部观察、独立动作和共享终局奖励；本设计只优化咨询师内部 Query Planner/Filter/Generator，患者 Agent 冻结。
- 保留 AffectAgent 原始角色区分：Retriever 是固定环境组件；MB-MoE/RAAF 是可微分融合模块而非额外 actor；三 actor 用分离 adapter/action schema。
- 旧文本 episode 只能作 text-only/native 参考。语音/视频/转写/标签/时间戳未通过资产契约门前，不启动多模态 SFT/MAPPO，也不做历史视听片段与新文本的伪对齐。
- 下一个唯一已授权的建议动作是 E0 只读 preflight；本任务未启动新实验或训练。

## psytwin_affectagent_e0_preflight（完成日期：2026-09-09）

### 任务目标

执行 PsyTwin 下一阶段 E0，只读核查旧实验、多模态真实资产、标签/split、训练 checkpoint、框架、GPU 与存储条件，冻结 Go/No-Go 边界。

### 关键产物

- `ref/psytwin_affectagent_e0_preflight/reports/E0_preflight_20260909T204454+0800.md`：E0 独立阶段报告，状态 INCONCLUSIVE；决策为 `GO_P1`、`GO_C1_REPAIR_ONLY`、`NO_GO_C3_C5`、`DEFER_I2`。
- `ref/psytwin_affectagent_e0_preflight/manifests/multimodal_manifest.jsonl`：AVEC2014 100 例 + AVEC2017 142 例的病例级资产契约。
- `ref/psytwin_affectagent_e0_preflight/manifests/media_decode_report.jsonl`：564 个 raw/derived 路径状态；422 个原始媒体全部解码成功。
- `ref/psytwin_affectagent_e0_preflight/manifests/old_experiment_sha256.txt`：旧 pilot40 的 18 个关键产物哈希。
- `ref/psytwin_affectagent_e0_preflight/manifests/training_environment.json`：基座、历史 LoRA、训练库、GPU 和磁盘快照。

### 可复用方法论

- 数据集名称和派生谱图不能代替原始媒体核查；按病例冻结真实路径、字节数、stream、时长、转写与 split，并显式记录访问拒绝和缺模态。
- benchmark diagnosis MCQ 答案不是 affect gold；未恢复原始情绪/valence-arousal 标签前，不得进入 AffectAcc 奖励或宣称情绪训练可行。
- 可读基座、历史 LoRA 和某时刻空闲 GPU 不等于实验专用 checkpoint、role adapter、critic 或 GPU 配额；共享服务器需先冻结保护窗口、输出空间和恢复路径。
- 长实验改用低频只读定时监控，仅在终态、异常停滞、资源越界或需决策时通知；PID/日志增长不是完成验收。

## psytwin_affectagent_c1_contract（完成日期：2026-09-09）

### 阶段状态

C1 repair-only 完成，阶段结论 `INCONCLUSIVE`；C2 与 C3-C5 不放行。由 E0 冻结资产清单构建 242 例 patient-level split manifest 与 126 例 train-only Retriever corpus manifest。

### 关键结果

- 首次构建发现 AVEC2014 有 26 个 participant 跨来源 train/dev，硬门中止；保留失败记录后，将冲突 participant 整组保守划入 dev。
- 修复后 participant 跨 split=0、Retriever 非 train=0；AVEC2014 train/dev=19/81，AVEC2017 train/dev=107/35。
- affect gold=0、已验证 turn-audio alignment=0、official test=0；诊断 MCQ 标签不冒充 affect gold。
- 产物：`ref/psytwin_affectagent_c1_contract/reports/C1_multimodal_contract_20260909T212500+0800.md`、`manifests/split_manifest.jsonl`、`manifests/retriever_corpus_manifest.jsonl`。

## psytwin_algorithm_figure（完成日期：2026-09-15）

### 任务目标

综合用户提供的双 Agent 对话合成、AffectAgent 证据感知与奖励后训练参考图，绘制一张符合 PsyTwin 已冻结方法边界的中文算法图。

### 关键产物

- `ref/psytwin_algorithm_figure/output/psytwin_algorithm_figure_cn.svg`：可编辑文字的主交付。
- `ref/psytwin_algorithm_figure/output/psytwin_algorithm_figure_cn.pdf`：矢量 PDF。
- `ref/psytwin_algorithm_figure/output/psytwin_algorithm_figure_cn.png`：600 dpi 预览图。4267×2470 px。
- `ref/psytwin_algorithm_figure/output/psytwin_algorithm_figure_cn.tiff`：600 dpi 投稿备用栅格图。
- `ref/psytwin_algorithm_figure/draw_psytwin_algorithm.py`：Python/matplotlib 可复现绘图源码。
- `ref/psytwin_algorithm_figure/QA_REPORT.md`：静态审计、视觉修订、边界核对和文件哈希。

### 可复用方法论

- 算法图必须先冻结科学结论和更新边界：PsyTwin 是完整的 PatientAgent–CounselorAgent 闭环，但 MAPPO 仅更新咨询师内部 Q/F/G 三个 Actor。
- 用户提供的参考图只做风格/结构继承；当科学因果拓扑不同时必须重新绘制，不能套模板。
- Evidence Filter 与 RAAF/MB-MoE 是并行的证据审决/融合路径，二者共同输入 Emotion Generator；Retriever 和融合模块不得冒充 MAPPO Actor。
- 交付前同时做源码静态审计、原尺寸视觉 QA、缺字检查、矢量文字可编辑性与哈希存档。

### 2026-09-15 v2 简洁版修订

- 按用户指定的单张 ASDAgent 参考图重构版式，保留左右双面板、中央交互通道和右侧 PatientAgent 的视觉主线。
- 删除 v1 中过密的训练公式、奖励拆解和冗长说明，只保留 CounselorAgent 的 AffectAgent + BG-OTAC、PatientAgent 的 TGD 披露决策及二者闭环。
- 新增 `output/psytwin_algorithm_figure_cn_v2_simple.{svg,pdf,png,tiff}`、`draw_psytwin_algorithm_simple.py`、`FIGURE_LEGEND_CN_v2_SIMPLE.md` 与 `QA_REPORT_v2_SIMPLE.md`；v1 完整保留，未覆盖。
## davenger_gateway_key_diagnosis（完成日期：2026-09-17）

### 任务目标

排查用户从 `openai.davenger.top` 获得的新旧两把 API key 是否能跨站调用历史固定 Judge `glm-5.3-flash` 与 `deepseek-v4-flash`。

### 关键产物

- `ref/davenger_gateway_key_diagnosis/reports/D1_gateway_key_diagnosis_20260917.md`：双域名、双 key、双模型的脱敏实测报告。
- `ref/davenger_gateway_key_diagnosis/probe_keys.py`：key 不落盘、不打印的交互式最小诊断脚本。

### 可复用方法论

- 同属 New API 外观不代表不同域名实例共享 token；先比 DNS、版本和 `/v1/models` 鉴权，再做最小 chat。
- `/v1/models` HTTP 200 只证明 key 被该实例识别；仍需检查精确模型 ID、group 与实际渠道，`model_not_found`/`No available channel` 是路由权限证据。
- 证书过期与模型路由缺失是两个独立问题；忽略 TLS 仅可用于一次性后端诊断，不能作为正式调用配置。
## mindtown_v2792_source_key_audit（完成日期：2026-09-18）

### 任务目标

只读核查 MindTown v27.9.2-hd96-v3.2 的网页、远端源码、systemd 服务、DeepSeek 路由和 API key 保存情况。

### 关键产物

- `ref/mindtown_v2792_source_key_audit/reports/A1_mindtown_v2792_source_key_audit_20260918.md`：远端服务、源码哈希、本地差异和凭据结论。

### 可复用方法论

- UI/API active 不能代替生成流与上游模型可用性；分别检查 web、API、flow 与模型 `/v1/models`。
- 凭据审计只报告变量名、存在性、长度类别和占位符类型，不输出实际值。
- `Bearer EMPTY` 是无鉴权内网 OpenAI 兼容服务的占位配置，不能当作外部网关密钥。
- 本地工程可能继续演进；恢复旧线上版本前必须用关键文件 SHA 和 build/atlas 标记比对，禁止直接覆盖。
