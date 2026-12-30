<div align="center">

# Audit Skills · 通用审计与合规技能包

面向任意 AI Agent 的跨平台审计、内控、合规与舞弊调查技能集合

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
![Skills](https://img.shields.io/badge/Skills-55-brightgreen)
![Domains](https://img.shields.io/badge/Domains-6-orange)
![Agent Agnostic](https://img.shields.io/badge/Runtime-Agent_Agnostic-lightgrey)

[快速开始](#快速开始) · [使用指南](#使用指南) · [技能目录](#技能目录) · [开发与维护](#开发与维护) · [免责声明](#免责声明)

</div>

本项目改编自 [lm93129/claude-for-audit](https://github.com/lm93129/claude-for-audit)（Apache-2.0），去除了对特定厂商插件机制与目录结构的绑定，将公共规则通过构建期模板展开为 **55 个自包含的 `SKILL.md`**。任何具备本地文件读取能力的 AI Agent（Claude Code、Codex、Cursor、DeepSeek Harness 等）均可使用。

> [!NOTE]
> 本仓库是技能源与安装源，**不会自动写入**你的全局技能目录或 `~/.agents/audit-profile/`。首次使用前，请先完成[安装](#快速开始)和对应领域的[执业档案初始化](#初始化执业档案)。

## 目录

- [特性](#特性)
- [快速开始](#快速开始)
  - [安装技能](#安装技能)
  - [初始化执业档案](#初始化执业档案)
- [使用指南](#使用指南)
  - [调用技能](#调用技能)
  - [局部调整参数](#局部调整参数)
- [技能目录](#技能目录)
  - [领域专属技能（14 个）](#领域专属技能14-个)
  - [业务技能（34 个）](#业务技能34-个)
  - [监控检查技能（7 个）](#监控检查技能7-个)
- [迁移指南](#迁移指南)
- [项目结构](#项目结构)
- [开发与维护](#开发与维护)
- [参考资料](#参考资料)
- [免责声明](#免责声明)
- [许可与致谢](#许可与致谢)

## 特性

- **跨 Agent 通用**：不依赖厂商插件机制；支持技能目录扫描的宿主可直接加载，不支持的宿主可通过显式读取 `AGENTS.md` 和 `SKILL.md` 使用。
- **产物自包含**：每个 `skills/<技能名>/` 目录仅包含一个 `SKILL.md`，单独复制即可离线执行，运行时不依赖 `tools/` 或 `template-src/`。
- **显式档案直读**：49 个非冷启动技能在正文中明确写出 Practice Profile 路径，不依赖宿主自动加载 `AGENTS.md`。
- **平台中立配置**：领域档案统一使用 `AGENTS.md`，与共享机构档案共同存放在 `~/.agents/audit-profile/`，多个 Agent 可共享同一套配置。
- **单点模板维护**：门禁、输出规则、冷启动流程、customize 写回流程与共享判定规则统一维护在 `tools/template-src/` 和 `profiles/`。
- **机构类型兼容**：同时适配外部会计师事务所和企业内部内审、合规、IT 团队。
- **连接器三态诚实标识**：`✓` 仅表示本次真实探测成功，`⚪` 表示已配置但未实测或未获授权实测，`✗` 表示未配置、无权限或实测失败。
- **默认 Markdown 交付**：底稿与报告默认输出 `.md`；仅在宿主具备对应工具且用户需要时另存 `.xlsx` / `.docx`，缺少 Office 工具不中断。

## 快速开始

### 安装技能

将本仓库克隆或下载到本地。所有安装方式都是把 `skills/` 下的**各个技能子目录**复制到宿主的技能扫描目录，保持 `<技能根目录>/<技能名>/SKILL.md` 的一层结构。

#### 方式 A：复制到跨工具通用目录（推荐）

DSH 等支持 `.agents/skills` 扫描的宿主，可共用同一份技能文件。Windows PowerShell 示例（在仓库根目录执行）：

```powershell
# 用户级：当前用户的所有项目可用
$src = (Resolve-Path ".\skills").Path
$dst = "$env:USERPROFILE\.agents\skills"
New-Item -ItemType Directory -Force -Path $dst | Out-Null
Copy-Item -Path "$src\*" -Destination $dst -Recurse -Force
```

如需仅对当前项目生效，将 `$dst` 改为 `<工作区根目录>\.agents\skills`（macOS / Linux 对应 `~/.agents/skills` 或 `<工作区>/.agents/skills`）。

也可以只安装到特定宿主目录：

| 宿主 | 用户级目录 | 项目级目录 | 备注 |
|---|---|---|---|
| 通用目录（推荐多工具共享） | `~/.agents/skills/` | `.agents/skills/` | DSH 等支持 `.agents` 扫描的宿主可用 |
| Claude Code | `~/.claude/skills/` | `.claude/skills/` | 执业档案仍统一读写 `~/.agents/audit-profile/` |
| DeepSeek Harness (DSH) | `~/.dsh/skills/` | `.dsh/skills/` | DSH 项目根目录取向上最近的 `.git` 所在目录，找不到时取当前工作目录 |

> [!TIP]
> 安装时复制整个 `<技能名>/` 文件夹，而不是只复制散落的文件。若目标目录已有同名技能，建议只保留一份，避免不同来源的版本不一致。

#### 方式 B：不自动扫描技能目录的 Agent / IDE 插件

只要 Agent 能读取本地文件，无需复制技能即可使用：

1. **通过仓库入口接入**：让 Agent 读取仓库根目录的 [`AGENTS.md`](AGENTS.md)，按其中规则挑选并读取 `skills/<技能名>/SKILL.md`。
2. **写入宿主 Rules / 系统指令**：

   ```text
   涉及审计、内控、合规、ITGC、舞弊调查任务时，先阅读 <绝对路径>/audit-skills/AGENTS.md，并按其规则读取对应 skills/<名称>/SKILL.md 与 ~/.agents/audit-profile/ 下的执业档案。
   ```

3. **单次临时使用**：直接让 Agent 读取某个 `SKILL.md` 全文并执行（需先完成该领域的冷启动采访，或确保档案已存在且有效）。

### 初始化执业档案

除 6 个冷启动技能外，其余 49 个非冷启动技能都有前置门禁：**本领域档案不存在或仍包含 `[PLACEHOLDER` / `[事务所名称]` 占位标记时，会停止实质性工作并要求先完成冷启动采访。**

所有正式执业档案保存在用户主目录下：

```text
~/.agents/audit-profile/
├── company-profile.md                 # 共享机构 / 事务所档案
├── statutory-audit/AGENTS.md          # 法定审计
├── internal-audit/AGENTS.md           # 内部审计
├── compliance-audit/AGENTS.md         # 合规审计
├── it-audit/AGENTS.md                 # IT 审计
├── forensic-audit/AGENTS.md           # 司法会计 / 舞弊审计
└── audit-quality/AGENTS.md            # 审计质量监控
```

**推荐方式**：在支持斜杠命令的环境中运行对应冷启动技能，例如：

```text
/statutory-cold-start-interview
```

不支持 `/` 命令时，直接对 Agent 说：

```text
请读取 skills/statutory-cold-start-interview/SKILL.md 并按它对我进行审计冷启动采访
```

冷启动会创建目录、写入本领域 `AGENTS.md`、同步创建或补全 `company-profile.md`，并自检确保无占位标记残留。常用参数：

- `--redo`：重新执行完整冷启动采访。
- `--check-integrations`：仅检查连接器状态并退出。
- `--side <行业>`：仅 `statutory-cold-start-interview` 支持，用于指定被审计单位行业。

其他注意事项：

- **手工预填**：可将 [`profiles/`](profiles) 下的 `company-profile.md` 与领域子目录复制到 `~/.agents/audit-profile/` 后填写。仓库里的 `profiles/` 只是空白模板，**不代表已生效配置**。
- **`[事务所名称]` 标记**：这是历史沿用的门禁占位检索标记之一。外部事务所填写事务所全称；企业内部团队填写**所属公司全称**并替换一级标题，事务所执业资质、注册会计师人数等专属字段填 `不适用` 或 `0`，不得虚构资质，也不得保留占位标记。
- **仅补共享档案**：若领域档案已完整，但 `company-profile.md` 缺失或含占位标记，直接运行对应冷启动（**不加 `--redo`**），Step 0 会走“仅补全共享档案”分支，不重问领域方法论。
- **连接器状态**：未经当前环境真实调用或探测成功的接口，不得标为 `✓`；不可用时按档案中的手工导出、Excel/CSV/PDF 上传等回退方式处理。

## 使用指南

### 调用技能

- **支持斜杠命令的宿主**：直接输入 `/<技能名>`，按技能顶部 `argument-hint` 附加参数，例如 `/materiality [上传试算表]`。
- **支持自然语言的宿主**：直接描述任务（如“帮我做一遍银行函证跟踪”或“检查这批权限清单”），由 Agent 按 `description` 匹配技能。
- **不支持斜杠命令的宿主**：明确要求 Agent 读取 `skills/<技能名>/SKILL.md` 全文并执行。
- **准则引用**：涉及中国注册会计师审计准则（CSA）编号时，可参考 [`references/auditing-standards/china-gaas.md`](references/auditing-standards/china-gaas.md)；引用具体条文前仍应以官方现行文本为准。

### 局部调整参数

只想修改风险偏好、报告风格、重要性参数等个别配置时，无需重跑完整冷启动：使用对应领域的 `*-customize` 技能（见下表），它会展示当前值、询问新值、说明影响、取得确认后最小范围写回、重读核对并展示前后对比。

## 技能目录

共 **55 个技能**：14 个带领域前缀的专属技能（6 冷启动 + 6 参数微调 + 2 报告起草）+ 34 个无前缀业务技能 + 7 个监控检查技能。

### 领域专属技能（14 个）

| 领域 | 执业档案目录 | 冷启动采访 | 参数微调 | 报告起草 |
|---|---|---|---|---|
| 法定审计 | `statutory-audit` | [`statutory-cold-start-interview`](skills/statutory-cold-start-interview/SKILL.md) | [`statutory-customize`](skills/statutory-customize/SKILL.md) | [`statutory-report-drafting`](skills/statutory-report-drafting/SKILL.md)（CSA 1501~1504） |
| 内部审计 | `internal-audit` | [`internal-cold-start-interview`](skills/internal-cold-start-interview/SKILL.md) | [`internal-customize`](skills/internal-customize/SKILL.md) | [`internal-report-drafting`](skills/internal-report-drafting/SKILL.md)（支持 `--executive` / `--detailed`） |
| 合规审计 | `compliance-audit` | [`compliance-cold-start-interview`](skills/compliance-cold-start-interview/SKILL.md) | [`compliance-customize`](skills/compliance-customize/SKILL.md) | — |
| IT 审计 | `it-audit` | [`it-cold-start-interview`](skills/it-cold-start-interview/SKILL.md) | [`it-customize`](skills/it-customize/SKILL.md) | — |
| 司法会计 / 舞弊审计 | `forensic-audit` | [`forensic-cold-start-interview`](skills/forensic-cold-start-interview/SKILL.md) | [`forensic-customize`](skills/forensic-customize/SKILL.md) | — |
| 审计质量监控 | `audit-quality`（前缀为 `quality-`） | [`quality-cold-start-interview`](skills/quality-cold-start-interview/SKILL.md) | [`quality-customize`](skills/quality-customize/SKILL.md) | — |

<details>
<summary>查看与原上游仓库技能位置的对照表</summary>

| 原仓库位置 | 现技能名 |
|---|---|
| `statutory-audit:cold-start-interview` | `statutory-cold-start-interview` |
| `statutory-audit:customize` | `statutory-customize` |
| `statutory-audit:report-drafting` | `statutory-report-drafting` |
| `internal-audit:cold-start-interview` | `internal-cold-start-interview` |
| `internal-audit:customize` | `internal-customize` |
| `internal-audit:report-drafting` | `internal-report-drafting` |
| `compliance-audit:cold-start-interview` | `compliance-cold-start-interview` |
| `compliance-audit:customize` | `compliance-customize` |
| `it-audit:cold-start-interview` | `it-cold-start-interview` |
| `it-audit:customize` | `it-customize` |
| `forensic-audit:cold-start-interview` | `forensic-cold-start-interview` |
| `forensic-audit:customize` | `forensic-customize` |
| `audit-quality:cold-start-interview` | `quality-cold-start-interview` |
| `audit-quality:customize` | `quality-customize` |

</details>

### 业务技能（34 个）

以下业务技能不带领域前缀，跨领域同名冲突已通过合并与参数模式避免。

#### 法定审计（10 个）

| 技能 | 用途 | 常用参数 / 输入 |
|---|---|---|
| [`analytical-review`](skills/analytical-review/SKILL.md) | 财务报表整体合理性分析性复核 | `--planning` / `--substantive` / `--final` |
| [`confirmations`](skills/confirmations/SKILL.md) | 银行与往来款函证、差异跟踪及替代程序（CSA 1312） | 往来款明细、函证科目 |
| [`ic-review`](skills/ic-review/SKILL.md) | 内部控制了解与控制测试（CSA 1231） | 业务流程描述、内控文档或流程图 |
| [`journal-entry-testing`](skills/journal-entry-testing/SKILL.md) | 异常日记账分录识别与舞弊风险测试（CSA 1141） | 序时账或科目明细账 |
| [`materiality`](skills/materiality/SKILL.md) | 计划重要性、实际执行重要性与明显微小错报阈值 | 企业基本情况或试算表 |
| [`review-notes`](skills/review-notes/SKILL.md) | 三级复核意见创建、跟踪与记录 | 待复核底稿/问题、复核层级 |
| [`risk-assessment`](skills/risk-assessment/SKILL.md) | 了解被审计单位环境并评估重大错报风险（CSA 1211） | 行业与基本情况、工商或财务数据 |
| [`sampling`](skills/sampling/SKILL.md) | 统计或非统计审计抽样设计（CSA 1314） | 测试目标、总体范围或待测数据 |
| [`substantive-testing`](skills/substantive-testing/SKILL.md) | 各财务报表项目实质性细节测试 | `--revenue` / `--ar` / `--inventory` 等科目参数、`--all`、`--expanded` |
| [`wp-generator`](skills/wp-generator/SKILL.md) | 按事务所规则汇总生成审计工作底稿（CSA 1131） | 底稿类型与各程序输出文件 |

#### 内部审计（5 个）

| 技能 | 用途 | 常用参数 / 输入 |
|---|---|---|
| [`audit-program`](skills/audit-program/SKILL.md) | 制定内审目标、范围、预算、资源与程序方案 | 被审计对象、上期结果与本期重点 |
| [`data-analytics`](skills/data-analytics/SKILL.md) | ERP/OA/业务数据分析与异常模式识别 | `--continuous`（持续监控）、`--refresh` |
| [`finding-drafting`](skills/finding-drafting/SKILL.md) | 按条件/标准/原因/影响/建议五要素起草审计发现 | 缺陷或异常描述 |
| [`process-risk-control`](skills/process-risk-control/SKILL.md) | 流程梳理、风险控制矩阵（RCM）与控制测试 | `--mapping` / `--rcm` / `--all` |
| [`remediation-tracking`](skills/remediation-tracking/SKILL.md) | 整改台账、进度跟踪、效果验证与状态报告 | `--report` / `--register`、整改项描述 |

#### 合规审计（5 个）

| 技能 | 用途 | 常用参数 / 输入 |
|---|---|---|
| [`anti-corruption`](skills/anti-corruption/SKILL.md) | 反商业贿赂：礼品招待、第三方尽调、招投标、返利与费用审批 | 台账文件或业务场景描述 |
| [`pip-compliance`](skills/pip-compliance/SKILL.md) | 个人信息保护合规（个保法、数安法、网安法） | 处理场景、隐私政策、流程文档或数据清单 |
| [`regulatory-checker`](skills/regulatory-checker/SKILL.md) | 法规检索、适用性分析与义务矩阵 | 业务场景/产品描述或制度文件 |
| [`sox-like`](skills/sox-like/SKILL.md) | 财务报告内控（ICFR）与 SOX-like 缺陷分类评价 | 内控制度、流程图、控制矩阵 |
| [`tax-compliance`](skills/tax-compliance/SKILL.md) | 税务登记、发票、申报、税会差异与优惠适用检查 | 总账、纳税申报表、发票台账等 |

#### IT 审计（4 个）

| 技能 | 用途 | 常用参数 / 输入 |
|---|---|---|
| [`application-control`](skills/application-control/SKILL.md) | 输入、处理、输出、接口与主数据等应用控制审计 | 应用名称、关键业务流程或控制矩阵 |
| [`caatt`](skills/caatt/SKILL.md) | 计算机辅助审计技术：脚本、SQL、日志与批量规则扫描 | 数据源、分析目标或日志/权限/交易数据 |
| [`data-migration-audit`](skills/data-migration-audit/SKILL.md) | 迁移准备、映射、ETL、对账、重跑与切换后检查 | 迁移项目、源/目标系统、对象与切换时间 |
| [`it-environment-review`](skills/it-environment-review/SKILL.md) | ITGC 五域与网络安全、等保 2.0 差距评价 | `--itgc` / `--cyber` / `--all` |

#### 司法会计 / 舞弊审计（5 个）

| 技能 | 用途 | 常用参数 / 输入 |
|---|---|---|
| [`benford-analysis`](skills/benford-analysis/SKILL.md) | 本福特定律首位/前两位数字分布检验 | 大样本 CSV / Excel 数值数据 |
| [`data-forensics`](skills/data-forensics/SKILL.md) | 日志、数据库、备份与邮件归档的电子数据取证分析 | 数据来源类型与调查范围 |
| [`red-flags`](skills/red-flags/SKILL.md) | 基于舞弊三角模型的红旗信号识别与风险初筛 | 财务报表、交易数据或背景信息 |
| [`transaction-analysis`](skills/transaction-analysis/SKILL.md) | 时间、金额、对手方、科目与循环路径异常交易分析 | 序时账、银行流水、往来明细 |
| [`whistleblower-triage`](skills/whistleblower-triage/SKILL.md) | 举报线索可信度、紧急性评估与 GREEN/YELLOW/RED 分级 | 举报内容或线索文件 |

#### 审计质量监控（5 个）

| 技能 | 用途 | 常用参数 / 输入 |
|---|---|---|
| [`documentation-qc`](skills/documentation-qc/SKILL.md) | 底稿完整性、勾稽一致性、签字与证据追溯检查 | 底稿索引、底稿文件夹或检查范围 |
| [`engagement-review`](skills/engagement-review/SKILL.md) | 审计策略、重大判断、错报与审计意见项目质量复核 | 底稿索引、重大判断备忘录、报告草稿 |
| [`ethics-screener`](skills/ethics-screener/SKILL.md) | 诚信、客观、胜任能力、保密等职业道德风险筛查 | 团队、项目或事件背景 |
| [`independence-check`](skills/independence-check/SKILL.md) | 财务利益、关联关系、受禁服务与轮换独立性检查 | 项目、客户、团队成员与非鉴证服务信息 |
| [`peer-review`](skills/peer-review/SKILL.md) | 同业互查 / 所内交叉检查与质量体系有效性评价 | 抽查项目范围或年度批次 |

### 监控检查技能（7 个）

监控技能**默认由用户手动触发**。如需周期自动执行，由用户自行配置宿主定时任务或系统调度器；建议频率仅供参考。

| 技能 | 来源领域 | 主要检查内容 | 建议频率 |
|---|---|---|---|
| [`deadline-watcher`](skills/deadline-watcher/SKILL.md) | 法定审计 | 现场工作、底稿归档、报告签发等截止日 | 每周一 |
| [`continuous-monitor`](skills/continuous-monitor/SKILL.md) | 内部审计 | 按连续监控规则检查关键流程异常（需先用 `data-analytics --continuous` 配置规则） | 每周一（高风险期可每日） |
| [`finding-follow-up`](skills/finding-follow-up/SKILL.md) | 内部审计 | 整改台账逾期情况与进度提醒 | 每月 1 日（逾期时每周加查） |
| [`policy-monitor`](skills/policy-monitor/SKILL.md) | 合规审计 | 合规制度过期、整改逾期与监管变化信号 | 每月 1 日 |
| [`control-monitor`](skills/control-monitor/SKILL.md) | IT 审计 | 高权限账号、紧急变更、备份失败与安全告警 | 每周一 |
| [`case-watch`](skills/case-watch/SKILL.md) | 司法会计 / 舞弊审计 | 未关闭案件、逾期线索、证据保全与待升级事项 | 每周一 |
| [`quality-watch`](skills/quality-watch/SKILL.md) | 审计质量监控 | 独立性确认缺失、归档逾期、复核未完成与高风险项目 | 每月 1 日 |

## 迁移指南

以下 4 组旧技能已两两合并，**旧目录不再存在**。外部定时任务、脚本、Agent Rules 或提示词若仍引用旧名称，请改为新技能名加对应参数：

| 旧技能目录 / 旧调用 | 新技能与推荐调用 | 模式说明 |
|---|---|---|
| `process-mapping`（`/process-mapping`） | `process-risk-control --mapping` | 只做流程步骤、控制节点与风险初评 |
| `risk-control-matrix`（`/risk-control-matrix`） | `process-risk-control --rcm` | 基于已有流程资料直接构建 RCM 与控制测试 |
| `gc-attestation`（`/gc-attestation`） | `it-environment-review --itgc` | IT 一般控制 5 域检查 |
| `cybersecurity-review`（`/cybersecurity-review`） | `it-environment-review --cyber` | 网络安全 8 域与等保 2.0 差距检查 |

`process-risk-control` 与 `it-environment-review` 也支持 `--all`；不指定参数时由模型按用户意图路由，意图不清时展示菜单确认。详见各自 `SKILL.md` 顶部的 `argument-hint`。

## 项目结构

```text
audit-skills/
├── AGENTS.md                       # 给任意 Agent 的总入口说明（选技能、读档案、门禁与边界）
├── README.md                       # 项目说明、安装使用、技能目录与维护指南
├── LICENSE                         # Apache-2.0 许可证
├── skills/                         # 55 个生成产物：<技能名>/SKILL.md（自包含）
├── profiles/                       # 空白执业档案模板；领域 AGENTS.md 同时是冷启动骨架模板源
│   ├── company-profile.md          #   共享机构/事务所档案模板
│   └── <领域目录>/AGENTS.md        #   6 个领域的执业档案模板
├── references/
│   └── auditing-standards/
│       └── china-gaas.md           # CSA 准则编号、现行名称与技能对照索引
└── tools/
    ├── build.mjs                   # 构建期模板展开命令（支持 --check）
    ├── verify.mjs                  # 全量一致性与回归校验（零外部依赖）
    ├── convert.mjs                 # 仅用于上游旧仓库初始迁移的历史脚本
    ├── lib/
    │   └── template-engine.mjs     # 模板定位、标记替换、骨架同步与构建比对引擎
    └── template-src/               # 构建模板源（公共内容唯一维护入口）
        ├── domains.mjs             #   领域元数据、参数、示例与合并技能映射
        ├── snippets.mjs            #   门禁/冷启动公共段/customize 写回等动态渲染函数
        ├── snippets/               #   静态共享片段（output/、adjustables/、控制测试等）
        └── skill-templates/        #   两个合并技能的整份正文模板
```

## 开发与维护

> [!IMPORTANT]
> `skills/*/SKILL.md` 内 `<!-- @gen:<id> -->` 到 `<!-- /@gen:<id> -->` 之间的内容，以及两个合并技能的整份文件，均由模板源生成。请勿直接手改生成片段；修改源文件后执行构建与校验。

构建与校验脚本基于 Node.js ES Modules，**零外部 npm 依赖**。在仓库根目录执行：

```bash
# 1. 修改模板源或 profiles/ 后，重新生成受影响的 skills/*/SKILL.md
node tools/build.mjs

# 2. 仅检查生成产物是否与模板源一致，不写文件（不一致时退出码为 1）
node tools/build.mjs --check

# 3. 全量一致性 + 构建同步 + 规则冲突回归检查（支持 --root <仓库根目录>）
node tools/verify.mjs
```

### 模板源与可编辑范围

| 要修改的内容 | 唯一维护源（改这里） | 生成后不要直接手改的位置 |
|---|---|---|
| 领域标签/前缀、冷启动参数与下一步建议、customize 领域示例、合并技能重点读取项 | `tools/template-src/domains.mjs` | 对应 `@gen` 块 |
| 业务/监控/customize 门禁、冷启动公共步骤、customize 写回流程 | `tools/template-src/snippets.mjs` | `SKILL.md` 内对应 `@gen` 标记块 |
| 各领域输出目录与命名规则 | `tools/template-src/snippets/output/<领域>.md` | 非冷启动业务技能的 `output` 标记块 |
| 各领域 customize「可调整项」清单 | `tools/template-src/snippets/adjustables/<领域>.md` | 6 个 customize 的 `customize-items` 标记块 |
| 控制测试样本量与偏差判定 | `tools/template-src/snippets/control-test-decision.md` | `ic-review`、`process-risk-control` 的 `control-test-decision` 块 |
| 整改状态与关闭口径 | `tools/template-src/snippets/remediation-status.md` | `remediation-tracking`、`finding-follow-up` 的 `remediation-status` 块 |
| 7 个监控技能的执行边界 | `tools/template-src/snippets/monitor-boundary.md` | 7 个监控技能的 `monitor-boundary` 块 |
| 领域空白档案结构与连接器图例 | `profiles/<领域>/AGENTS.md` | 冷启动 `2.1` 内嵌 `markdown` 骨架代码块（构建时自动同步） |
| `process-risk-control` 正文 | `tools/template-src/skill-templates/process-risk-control.md` | 该技能整份 `SKILL.md` |
| `it-environment-review` 正文 | `tools/template-src/skill-templates/it-environment-review.md` | 该技能整份 `SKILL.md` |

维护约定：

- **普通业务段落**：未列入上表的段落直接写在 `skills/<名称>/SKILL.md` 标记块之外，构建脚本会原样保留；请勿删改 `@gen` 边界标记。
- **合并技能整模板生成**：两个合并技能由 `skill-templates/` 完整模板替换 `{{GATE_BLOCK}}` / `{{CONTROL_TEST_BLOCK}}` / `{{OUTPUT_BLOCK}}` 后生成，整份 `SKILL.md` 均视为产物。
- **目录数量保护**：构建脚本不会自动删除技能目录。技能目录的新增、合并或移除须由维护者显式执行；当前目录数不等于 55 时，构建和校验都会报错，以防误删。
- **模板与用户配置区分**：`profiles/` 只是空白骨架及模板源；用户真正生效的配置位于 `~/.agents/audit-profile/`。

<details>
<summary><code>tools/verify.mjs</code> 检查项明细</summary>

- **数量与命名**：55 个一层技能目录（6 冷启动 + 49 非冷启动），`name` 与目录名一致、kebab-case、frontmatter 字段白名单与 LF 换行。
- **平台与引用卫生**：无旧 `CLAUDE.md` / `~/.claude` / `插件` 表述残留；正文 `/技能名` 引用均指向现存技能；`argument-hint` 声明的 `--flag` 均在正文出现。
- **门禁与档案路径**：49 个非冷启动技能恰好含 1 个门禁块，写对本领域档案、`company-profile.md` 路径及对应冷启动命令；6 个冷启动含 `--redo` / `--check-integrations` 参数处理。
- **模板源同步**：通过共享模板引擎在内存中预演构建并与磁盘比对，检查所有 `SKILL.md` 是否与模板源同步。
- **骨架一致与连接器三态**：冷启动 `2.1` 内嵌骨架与 `profiles/<领域>/AGENTS.md` 去注释正文逐字相等；6 套模板使用 `[✓/⚪/✗]` 与统一图例；注释无字面占位冲突、无写死历史日期。
- **规则冲突回归**：customize 确认/最小写回/重读/对比流程完整；抽样示例符合二项分布风险约束；控制测试判定、整改状态/关闭条件与监控边界跨技能一致；4 个旧技能名不再出现在任何 `SKILL.md` 中。
- **准则索引完整性**：`china-gaas.md` 引用的技能名均真实存在，且不含已修正的错误准则编号映射。

</details>

<details>
<summary>关于 <code>tools/convert.mjs</code>（仅用于从上游首次迁移）</summary>

- 该脚本对应上游原仓库的初始转换骨架，**不生成当前 55 技能的两组同域合并布局，也不会运行 `tools/build.mjs`**，不能复现后续手工修复与构建源。
- 脚本带有防误删保护：必须显式传 `--src`，默认输出到独立的 `build/audit-skills/` 目录，不清空目录，也不直接覆盖当前带门禁的已修复目录。
- **同步上游新版本的安全流程**：先输出到临时目录，例如：

  ```bash
  node tools/convert.mjs --src <上游目录> --out ./build/sync-test
  ```

  然后人工比对，将有价值的上游领域规则改动合并进 `tools/template-src/`、`profiles/` 或标记块外的业务正文，最后执行 `node tools/build.mjs` 与 `node tools/verify.mjs`。**切勿用 `convert.mjs` 直接覆盖 `skills/`。**

</details>

## 参考资料

- [`references/auditing-standards/china-gaas.md`](references/auditing-standards/china-gaas.md)：CSA 审计准则与职业道德守则常用编号、现行名称及对应技能索引。已核对修正抽样（CSA 1314）、函证（CSA 1312）、分析程序（CSA 1313）、关联方（CSA 1323）、期后事项（CSA 1332）、集团审计（CSA 1401）等易混编号；引用具体条文前请以官方现行文本为准。
- [`AGENTS.md`](AGENTS.md)：面向 Agent 的技能选择、档案读取、前置门禁与行为边界说明。

## 免责声明

- **草稿而非结论**：所有产出均为工作底稿草稿或初步发现，不构成审计结论、鉴证意见或监管结论，最终判断须由具备授权的专业人员作出。
- **不虚构连接与动作**：MCP、ERP、企查查、企业 IM 等接口以当前环境实际可调用的工具为准；未连接时按技能与档案中的回退方式让用户上传 Excel/CSV/PDF 或手工整理，绝不编造接口数据或声称已发送外部消息。
- **保密与权限**：司法会计与质控资料敏感，使用时须严格遵循执业档案中的角色权限、独立性检查和保密要求。

## 许可与致谢

- 本项目基于 [Apache License 2.0](LICENSE) 开源。
- 原始技能体系改编自 [lm93129/claude-for-audit](https://github.com/lm93129/claude-for-audit)（Apache-2.0）；本仓库在其基础上进行了跨 Agent 通用化、技能合并、门禁统一、Practice Profile 路径中立化与模板化构建改造。
