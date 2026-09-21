# Handoff manifest

生成日期：2026-09-21  
来源目录：`E:\data expand`  
目标用途：私有 GitHub 仓库中的跨电脑 Agent 交接。

## 已同步

- 顶层项目说明、路线图、完成记录及研究说明。
- 开放咨询评测文档、LaTeX/Markdown/Word/PDF 交付物。
- `model_comparison_v11_fair_20260912/` 与 DPO3 对照目录中的代码、协议、配置和已保留评测结果。
- 评测方法 PPT、Figure 2 可编辑资产、Nature 风格评测图。
- 开放咨询流程图的 Python/JavaScript 构建脚本以及 SVG、PNG、PDF、可编辑 PPTX。
- `outputs/mindloom_latest_eval_20260920/` 中的最新汇总表和检查资产。

当前交接副本约 346 个文件、124.2 MB；推送前以 Git 暂存清单再次复核。

## 明确未同步

- `id_218_ed25519`、`id_218_ed25519_caseform_v31`、`.tmp_id_218_eval`：SSH 私钥或相关临时文件。
- `ref/`：约 1.4 GB，包含历史运行、病例/患者相关资产、大型数据集和压缩包；需要单独授权与受控存储。
- `tmp/`、浏览器 `chrome_profile` / `edge_profile`、Crashpad、Cookies、History、Login Data 等本机状态。
- `node_modules/`、`__pycache__/`、日志、数据库、转储、PID、临时文件。
- TIFF 等超大派生图；可由已同步的 SVG/PDF/PNG 或构建脚本重新生成。

## 安全检查

- 私钥标记与常见 GitHub/OpenAI/Google token 格式扫描：未在交接副本中检出。
- 最大单文件约 22.76 MB，低于 GitHub 100 MB 单文件限制。
- GitHub 仓库必须保持 Private；不要改为 Public，除非完成独立的数据与许可证审计。
