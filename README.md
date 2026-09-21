# MindLoom Agent Handoff

这是从 `E:\data expand` 生成的私有云端交接仓库，用于让另一台电脑上的 Agent 读取当前工作、复现实验并继续编辑。

## 建议阅读顺序

1. `AGENT_README.md`：项目边界、目录与协作约定。
2. `roadmap.md`：当前路线图。
3. `completed_tasks.md`：已完成工作及证据。
4. `open_consultation_eval_docs_20260916/`：开放咨询三类模型评测方法与资产路径。
5. `model_comparison_v11_fair_20260912/`：公平评测代码、协议与已保留结果。
6. `open_consultation_flowchart_20260918/`：开放咨询评测流程图源文件和可编辑 PPTX/SVG。
7. `outputs/mindloom_latest_eval_20260920/`：截至 2026-09-20 的评测汇总与预览。

## 接手提示

- 先执行只读审计，再修改或继续运行。
- 保持“不覆盖、版本化输出、失败记录可追溯”。
- 开放咨询的模态结论应使用同病例配对差值；安全事件与帮助性/自然性分开报告。
- 当前开放咨询 v2 评测为部分完成状态，不要写成全部完成。
- 本仓库不包含 SSH 私钥、浏览器资料、原始患者运行目录及大体积历史 `ref/` 资产。

完整排除范围见 `HANDOFF_MANIFEST.md`。
