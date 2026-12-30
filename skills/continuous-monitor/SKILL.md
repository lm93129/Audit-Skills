---
name: continuous-monitor
description: 【内部审计】监控检查技能（默认手动触发，可配置定时任务）——按已保存的连续监控规则集检查关键流程的合规性和异常情况，建议每周检查一次。需先通过 data-analytics 的 --continuous 模式配置规则。
---

# Continuous Monitor（监控技能）

<!-- @gen:gate -->
## 前置：加载 Practice Profile

1. 用文件读取工具显式读取以下正式档案（`~` 为用户主目录；不要依赖宿主自动加载，也不要把技能包仓库中的 `profiles/` 模板当成已生效的用户配置）：
   - 本领域执业档案：`~/.agents/audit-profile/internal-audit/AGENTS.md`
   - 共享机构/事务所档案：`~/.agents/audit-profile/company-profile.md`
2. 若执业档案不存在，或仍含未填必填路径占位标记（字面检索 `[PLACEHOLDER` 或 `[事务所名称]` 命中）→ **停止实质性工作**，告知用户先运行 `/internal-cold-start-interview` 完成冷启动采访（不支持斜杠命令的环境：读取并执行 `skills/internal-cold-start-interview/SKILL.md`），完成初始化后再回到本技能。
3. 通过门禁后，本技能正文中提到的“Practice Profile”均指上述本领域执业档案。
<!-- /@gen:gate -->

## 目的

内审最重要的价值之一是及时发现问题。本技能按已配置的规则集执行定期检查，帮助在问题扩大前预警。

## 建议执行频率

> 本技能默认按需手动触发（直接说明需求，或在支持斜杠命令的 Agent 中输入 `/continuous-monitor`）；如需按以下周期自动执行，可配置宿主 Agent 的定时任务或系统调度器定期调用本技能。

每周一上午。可根据风险状况调整——高风险期改为每日。

## 工作流

1. 读取规则集文件 `~/.agents/audit-profile/internal-audit/continuous-rules.md`（其中记录了由 `/data-analytics --continuous` 保存的规则）。
   - 若文件不存在或规则表为空 → 提示用户先运行 `/data-analytics --continuous` 配置监控规则，然后结束本次检查，**不得虚构监控结果**。
2. 获取各规则对应的数据（连接可用 ERP/数据库工具，或请用户上传对应数据表），按规则集逐条计算执行（复杂规则可调用 `/data-analytics`）。
3. 仅将每条规则的「最近检查日期」与「最近结果/状态」两列更新回 `continuous-rules.md`；不得改动规则条件、阈值、频率或新增/删除规则行，也不得修改同目录下的 `AGENTS.md` 执业档案正文。
4. 如有异常 → 生成预警通知文本（仅在用户明确要求且环境具备企业 IM 发送工具时才提议代发，否则输出供用户转发）。

## 输出

正常 → "本周监控完成，未发现异常。"

异常 → 预警通知 + 异常明细 + 建议后续步骤。

<!-- @gen:monitor-boundary -->
## 执行边界

- 本技能只做检查与汇总，不擅自修改 Practice Profile（`AGENTS.md`）或业务台账原始数据。
- **规则状态回写的唯一例外**：当本技能工作流要求执行 `continuous-rules.md` 规则集时，仅允许更新对应规则的「最近检查日期」与「最近结果/状态」两列；未经用户明确确认不得改动规则条件、阈值、频率或增删规则。未执行该规则集的检查任务全程只读。
- 仅在当前环境确实提供企业 IM（企业微信 / 飞书 / 钉钉）发送工具（如 MCP 工具）且用户明确要求或确认时，才提议或执行发送提醒；否则将提醒文本整理在回复中供用户手工转发，绝不声称已代为发送。
<!-- /@gen:monitor-boundary -->
