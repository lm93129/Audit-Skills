# 通用审计与合规技能包（跨 Agent Skills）

本目录改编自 [lm93129/claude-for-audit](https://github.com/lm93129/claude-for-audit)（Apache-2.0，见 `LICENSE`），已去除特定厂商插件机制与目录绑定，做成**任何具备文件读取能力的 AI Agent 都能直接使用**的通用技能包。

> **当前状态**：包含 **55 个生成后的自包含技能**与 6 套领域执业档案模板（另附 1 份共享机构/事务所档案模板）；尚未写入你的全局技能目录或 `~/.agents/audit-profile/`。本仓库已引入构建期模板源，公共规则在源文件统一维护、构建时展开进各 `SKILL.md`。

## 通用化与构建设计要点

1. **档案文件名统一为 `AGENTS.md`**：6 份领域档案模板使用跨 Agent 通用的 `AGENTS.md`，宿主可自动加载，技能也会显式直读。
2. **不依赖自动发现，显式路径直读**：55 个 `SKILL.md` 内部都明确写出了档案读取路径（形如 `~/.agents/audit-profile/statutory-audit/AGENTS.md`）。即使 Agent 从不自动加载 `AGENTS.md`，只要按技能指令用读文件工具读取即可。
3. **产物自包含 + 源文件单点维护**：每个 `skills/<名称>/` 仍只有一个 `SKILL.md`，单独复制到宿主技能目录即可离线执行；公共门禁、输出规则、冷启动公共段、customize 可调整项与写回流程、共享控制测试/整改状态/监控边界规则由 `tools/template-src/` 和 `profiles/` 在构建时展开生成。
4. **平台中立的档案目录**：执业档案统一放在 `~/.agents/audit-profile/`，不绑定 `~/.claude` 或 `~/.dsh`，多个 Agent 可共享同一套配置。
5. **连接器三态与机构兼容**：连接器状态统一为 `✓`（实测成功）/ `⚪`（已配置未实测或未获授权实测）/ `✗`（未配置、无权限或失败）；共享 `company-profile.md` 同时兼容会计师事务所和企业内部职能团队。
6. **双层 Agent 入口文档**：根目录 `AGENTS.md` 写给任意 Agent（如何选技能、读档案、遵守门禁与边界）；`profiles/<领域>/AGENTS.md` 写给用户的领域执业档案。

## 目录结构

```text
audit-skills/
├── AGENTS.md                   # 给任意 Agent 的总入口说明（进入本目录即可读取）
├── README.md                   # 本说明（安装方法、构建规则 + 完整映射表）
├── skills/                     # 55 个生成产物，一层结构：<技能名>/SKILL.md（自包含）
├── profiles/                   # 空白执业档案模板；领域 AGENTS.md 同时是冷启动骨架的模板源
│   ├── company-profile.md      #   共享机构/事务所档案模板
│   └── <领域目录>/AGENTS.md    #   6 个领域的执业档案模板
├── references/
│   └── auditing-standards/china-gaas.md  # CSA 准则编号与技能对照索引
├── tools/
│   ├── build.mjs               # 构建期模板展开命令（支持 --check）
│   ├── verify.mjs              # 全量一致性与回归校验（零外部依赖）
│   ├── lib/template-engine.mjs # 模板定位、标记替换、骨架同步与构建比对引擎
│   ├── template-src/           # 构建模板源（唯一维护入口）
│   │   ├── domains.mjs         #   领域元数据、参数、示例与合并技能映射
│   │   ├── snippets.mjs        #   门禁/冷启动公共段/customize 写回等动态渲染函数
│   │   ├── snippets/           #   静态共享片段（output/、adjustables/、控制测试、整改状态、监控边界）
│   │   └── skill-templates/    #   两个合并技能的整份正文模板
│   └── convert.mjs             # 仅用于上游旧仓库初始迁移的历史脚本（不生成当前合并布局）
└── LICENSE                     # Apache-2.0
```

## 给其他 Agent 用的方式

### A. 支持 Skills 目录扫描的 Agent（如 Claude Code、DSH、Codex 等）

DSH 同时支持项目级 `.agents/skills`、`.dsh/skills` 和用户级 `~/.agents/skills`、`~/.dsh/skills`（仅扫描一层 `<名称>/SKILL.md`）。推荐优先用通用的 `.agents` 目录，让多个工具指向同一份文件：

- **跨工具项目级**：把 `skills/*` 复制到 `<工作区根目录>/.agents/skills/`
- **跨工具用户级（所有项目可用）**：把 `skills/*` 复制到 `~/.agents/skills/`（Windows 即 `C:\Users\<你>\.agents\skills\`）

在 PowerShell 中执行（示例：装到通用用户级目录）：

```powershell
$src = 'D:\Documents\deepseek-harness\default-workspace\audit-skills\skills'
$dst = "$env:USERPROFILE\.agents\skills"
New-Item -ItemType Directory -Force -Path $dst | Out-Null
Copy-Item -Path "$src\*" -Destination $dst -Recurse -Force
```

如果你只想在某一个工具里用，也可以拷到它自己的技能目录：
- Claude Code：`~/.claude/skills/` 或项目内 `.claude/skills/`（档案路径仍统一读写 `~/.agents/audit-profile/`）。
- DSH：`~/.dsh/skills/` 或项目内 `.dsh/skills/`（注意 DSH 的项目根目录是向上最近的 `.git` 所在目录，找不到才取当前工作目录）。

> **复制与重名说明**：安装时复制整个 `<技能名>/` 文件夹（当前每个文件夹只有一个自包含 `SKILL.md`）。同一目标目录下若已有同名技能，不同宿主按各自优先级处理，建议同一名字只保留一份，避免版本不一致。

### B. 不自动扫描 Skills 目录的 Agent / IDE 插件 / 自定义脚本

只要对方有读取本地文件的能力，任选一种方式接入：
1. 把整个 `audit-skills` 文件夹放到工作区（或告诉它路径），让对方读取根目录的 `AGENTS.md`，按其中指引挑选并读取 `skills/<名称>/SKILL.md`。
2. 在对方项目的系统指令 / Rules 文件里加一行：
   ```text
   涉及审计、内控、合规、ITGC、舞弊调查任务时，先阅读 <绝对路径>/audit-skills/AGENTS.md，并按其规则读取对应 skills/<名称>/SKILL.md 与 ~/.agents/audit-profile/ 下的执业档案。
   ```
3. 单次使用时直接把某个 `SKILL.md` 文件全文贴给对方（或让它读取该文件）并按其执行（前提是档案已存在或先做冷启动采访）。

## 执业档案（Practice Profile）初始化

所有领域共享 `~/.agents/audit-profile/company-profile.md`，各领域独立使用 `~/.agents/audit-profile/<领域目录>/AGENTS.md`。

**推荐初始化方法**：在已安装技能的环境中输入或说出对应冷启动技能，例如：

```text
/statutory-cold-start-interview
```

若环境不支持 `/` 命令，直接说：“请读取 `skills/statutory-cold-start-interview/SKILL.md` 并按它对我进行审计冷启动采访”。完成后会创建 `~/.agents/audit-profile/` 目录并写入正式档案。

- **手工预填**：把 `profiles/` 里的 `company-profile.md` 和各子目录复制到 `~/.agents/audit-profile/` 下，填好必填占位项。
- **`[事务所名称]` 保留占位标记说明**：它是全部非冷启动门禁沿用的字面检索标记之一（另一个是 `[PLACEHOLDER`）。外部会计师事务所填事务所全称；企业内部内审/合规/IT 团队填**所属公司全称**并替换一级标题。企业内部团队对执业资质、CPA 人数等事务所专属字段填 `不适用` 或 `0` 即可，正式档案中不得残留 `[事务所名称]` 或 `[PLACEHOLDER`。
- **仅补共享档案**：若本领域 `AGENTS.md` 已完整但 `company-profile.md` 被误删或仍有 `[事务所名称]` 占位，直接运行对应冷启动（**不加 `--redo`**），Step 0 会走“仅补全共享档案”分支，确认公司全称后只补写共享档案，不重问领域方法论。
- **连接器状态**：`✓` 仅用于本次真实探测成功的接口；已配置但未实测/未授权实测标 `⚪`；未配置、无权限或实测失败标 `✗`，同时写清手工导出/上传的回退方式。
- **默认输出格式**：所有技能默认输出 Markdown（.md）底稿/报告并遵循档案中的输出目录与命名规则；仅在宿主具备电子表格/Word 生成工具且用户需要时才另存 `.xlsx` / `.docx`，缺少 Office 工具不中断。

## 模板构建与维护规则（重要）

### 命令

```powershell
# 1. 修改模板源或 profiles/ 后，重新生成受影响的 skills/*/SKILL.md
node tools/build.mjs

# 2. 仅检查生成产物是否与模板源一致，不写文件（不一致时退出码为 1）
node tools/build.mjs --check

# 3. 全量一致性 + 构建同步 + 冲突回归检查
node tools/verify.mjs
```

### 模板源与可编辑范围

| 要修改的内容 | 唯一维护源（改这里） | 生成后不要直接手改的位置 |
|---|---|---|
| 领域标签/前缀、冷启动参数与下一步建议、customize 领域示例、两个新技能的重点读取项 | `tools/template-src/domains.mjs` | 对应的 `@gen` 块 |
| 业务/监控门禁、customize 门禁、冷启动 Step 0 / Part 0 / 提问节奏 / 2.2 / 2.3 / Step 3、customize 写回流程 | `tools/template-src/snippets.mjs` | `SKILL.md` 内对应 `@gen` 标记块 |
| 各领域输出目录与命名规则 | `tools/template-src/snippets/output/<领域>.md` | 各非冷启动业务技能的 `output` 标记块 |
| 各领域 customize「可调整项」清单 | `tools/template-src/snippets/adjustables/<领域>.md` | 6 个 customize 的 `customize-items` 标记块 |
| 控制测试样本量与偏差判定 | `tools/template-src/snippets/control-test-decision.md` | `ic-review` 和 `process-risk-control` 中的 `control-test-decision` 块 |
| 整改状态与关闭口径 | `tools/template-src/snippets/remediation-status.md` | `remediation-tracking` 与 `finding-follow-up` 中的 `remediation-status` 块 |
| 7 个监控技能的执行边界 | `tools/template-src/snippets/monitor-boundary.md` | 7 个监控技能中的 `monitor-boundary` 块 |
| 领域空白档案结构与连接器图例 | `profiles/<领域>/AGENTS.md` | 冷启动 `2.1` 的 ` ```markdown ` 内嵌代码块（构建时自动同步） |
| `process-risk-control` 正文 | `tools/template-src/skill-templates/process-risk-control.md` | 该技能整份 `SKILL.md` |
| `it-environment-review` 正文 | `tools/template-src/skill-templates/it-environment-review.md` | 该技能整份 `SKILL.md` |

- **未列入上表的普通业务段落**：仍直接写在对应 `skills/<名称>/SKILL.md` 的标记块之外，构建脚本会原样保留；不要把 `@gen` 标记删坏。
- **两个合并技能采用整模板生成**：它们由 `skill-templates/` 下的完整模板替换 `{{GATE_BLOCK}}` / `{{CONTROL_TEST_BLOCK}}` / `{{OUTPUT_BLOCK}}` 后生成，整份 `SKILL.md` 都视为产物。
- **构建脚本不自动删除目录**：技能目录的新增、合并或移除由维护者显式执行；若目录数不等于 55，构建和校验都会报错，防止误删。
- **`profiles/` 与 `skills/` 的关系**：用户真正生效的配置在 `~/.agents/audit-profile/`；仓库 `profiles/` 只是空白模板及冷启动骨架的模板源，冷启动落盘时仍须替换全部必填占位值。

## 完整技能映射表（55 个）

### 1. 带领域前缀的 14 个技能

| 原仓库位置 | 现技能名（支持斜杠的环境可用 `/技能名`） | 领域 |
|---|---|---|
| `statutory-audit:cold-start-interview` | `statutory-cold-start-interview` | 法定审计 (statutory-audit) |
| `statutory-audit:customize` | `statutory-customize` | 法定审计 (statutory-audit) |
| `statutory-audit:report-drafting` | `statutory-report-drafting` | 法定审计 (statutory-audit) |
| `internal-audit:cold-start-interview` | `internal-cold-start-interview` | 内部审计 (internal-audit) |
| `internal-audit:customize` | `internal-customize` | 内部审计 (internal-audit) |
| `internal-audit:report-drafting` | `internal-report-drafting` | 内部审计 (internal-audit) |
| `compliance-audit:cold-start-interview` | `compliance-cold-start-interview` | 合规审计 (compliance-audit) |
| `compliance-audit:customize` | `compliance-customize` | 合规审计 (compliance-audit) |
| `it-audit:cold-start-interview` | `it-cold-start-interview` | IT 审计 (it-audit) |
| `it-audit:customize` | `it-customize` | IT 审计 (it-audit) |
| `forensic-audit:cold-start-interview` | `forensic-cold-start-interview` | 司法会计/舞弊审计 (forensic-audit) |
| `forensic-audit:customize` | `forensic-customize` | 司法会计/舞弊审计 (forensic-audit) |
| `audit-quality:cold-start-interview` | `quality-cold-start-interview` | 审计质量监控 (audit-quality) |
| `audit-quality:customize` | `quality-customize` | 审计质量监控 (audit-quality) |

### 2. 不带领域前缀的 34 个业务技能（按领域分组）

- **法定审计 (statutory-audit，10 个)**：`analytical-review`、`confirmations`、`ic-review`、`journal-entry-testing`、`materiality`、`review-notes`、`risk-assessment`、`sampling`、`substantive-testing`、`wp-generator`
- **内部审计 (internal-audit，5 个)**：`audit-program`、`data-analytics`、`finding-drafting`、`process-risk-control`（合并原流程梳理与 RCM）、`remediation-tracking`
- **合规审计 (compliance-audit，5 个)**：`anti-corruption`、`pip-compliance`、`regulatory-checker`、`sox-like`、`tax-compliance`
- **IT 审计 (it-audit，4 个)**：`application-control`、`caatt`、`data-migration-audit`、`it-environment-review`（合并原 ITGC 与网络安全评价）
- **司法会计/舞弊审计 (forensic-audit，5 个)**：`benford-analysis`、`data-forensics`、`red-flags`、`transaction-analysis`、`whistleblower-triage`
- **审计质量监控 (audit-quality，5 个)**：`documentation-qc`、`engagement-review`、`ethics-screener`、`independence-check`、`peer-review`

合计核对：14（领域前缀）+ 34（无前缀业务）+ 7（下方监控）= **55 个**。

### 3. 7 个监控检查技能（默认手动触发）

| 技能名 | 来源领域 | 建议执行频率 |
|---|---|---|
| `deadline-watcher` | 法定审计 (statutory-audit) | 每周一 |
| `continuous-monitor` | 内部审计 (internal-audit) | 每周一（高风险期可每日） |
| `finding-follow-up` | 内部审计 (internal-audit) | 每月 1 日（有逾期时每周加查） |
| `policy-monitor` | 合规审计 (compliance-audit) | 每月 1 日 |
| `control-monitor` | IT 审计 (it-audit) | 每周一 |
| `case-watch` | 司法会计/舞弊审计 (forensic-audit) | 每周一 |
| `quality-watch` | 审计质量监控 (audit-quality) | 每月 1 日 |

### 4. 本次合并与调用迁移对照

以下 4 个旧技能目录已删除，外部定时任务、脚本、Agent Rules 或提示词若引用旧命令，请改为新名称加对应模式参数：

| 旧技能目录 / 旧调用 | 新技能与推荐参数 | 模式说明 |
|---|---|---|
| `process-mapping`（原 `/process-mapping`） | `process-risk-control --mapping`（或 `/process-risk-control --mapping`） | 只做流程步骤、控制节点与风险初评 |
| `risk-control-matrix`（原 `/risk-control-matrix`） | `process-risk-control --rcm`（或 `/process-risk-control --rcm`） | 基于已有流程资料直接做 RCM 与控制测试 |
| `gc-attestation`（原 `/gc-attestation`） | `it-environment-review --itgc`（或 `/it-environment-review --itgc`） | IT 一般控制 5 域检查 |
| `cybersecurity-review`（原 `/cybersecurity-review`） | `it-environment-review --cyber`（或 `/it-environment-review --cyber`） | 网络安全 8 域与等保 2.0 差距检查 |

两个新技能也支持 `--all`（不指定时由模型按用户意图路由，意图不清会展示菜单确认），详见各自 `SKILL.md` 顶部 `argument-hint`。

## 校验与一致性维护

`node tools/verify.mjs`（支持 `--root <仓库根目录>`）当前会检查：
- **数量与命名**：55 个一层技能目录（6 冷启动 + 49 非冷启动），`name` 与目录名一致、kebab-case、frontmatter 字段白名单与 LF 换行。
- **平台与引用卫生**：无旧 `CLAUDE.md` / `~/.claude` / `插件` 表述残留；所有正文 `/技能名` 引用指向现存技能；`argument-hint` 中声明的 `--flag` 均在正文出现。
- **门禁与档案路径**：49 个非冷启动技能恰好含 1 个门禁块，写对本领域档案、`company-profile.md` 路径及对应冷启动命令；6 个冷启动含 `--redo` / `--check-integrations` 参数处理。
- **模板源同步**：通过共享模板引擎检查所有 `SKILL.md` 与 `tools/template-src/`、`profiles/` 是否同步（等同于在内存中预演一次构建并与磁盘比对）。
- **骨架逐字一致与连接器三态**：冷启动 `2.1` 内嵌 `markdown` 骨架与 `profiles/<领域>/AGENTS.md` 去注释正文逐字相等；6 套模板的「可用连接器」表使用 `[✓/⚪/✗]` 与统一图例；注释无字面占位冲突、无写死历史日期。
- **规则冲突回归**：6 个 customize 均具备完整确认/最小写回/重读/对比流程和独立可调整项清单；属性抽样示例符合二项分布风险约束且保留旧错误反例警示；`ic-review` 与 `process-risk-control` 内联同一控制测试判定片段；`remediation-tracking` 与 `finding-follow-up` 共享四类主状态与四项关闭条件；7 个监控共享含连续规则状态回写豁免的执行边界；4 个被合并旧技能名不再出现在任何 `SKILL.md` 中。
- **准则索引完整性**：`china-gaas.md` 引用的技能名均真实存在，且不含已修正的错误准则编号映射。

### 关于 `tools/convert.mjs`（仅用于从上游原仓库首次迁移）

- 该脚本对应上游原仓库的初始转换骨架，**不生成当前 55 技能的两组同域合并布局，也不会运行 `tools/build.mjs`**；本仓库后续手工修复和构建源也不由它复现。
- 脚本已做防误删保护：必须显式传 `--src`，默认输出到独立的 `build/audit-skills/` 目录，不执行 `rmSync` 清空目录，也不会直接覆盖当前带门禁的已修复目录。
- 若需同步上游新版本：先输出到临时目录（如 `node tools/convert.mjs --src <上游目录> --out ./build/sync-test`），再人工比对把有价值的上游领域规则改动合并进 `tools/template-src/`、`profiles/` 或标记块外的业务正文，执行 `node tools/build.mjs` 与 `node tools/verify.mjs`。**切勿用它直接覆盖 `skills/`。**

## 参考资料

- `references/auditing-standards/china-gaas.md`：CSA 审计准则与职业道德守则常用编号、现行名称及对应技能索引。已核对修正抽样（CSA 1314）、函证（CSA 1312）、分析程序（CSA 1313）、关联方（CSA 1323）、期后事项（CSA 1332）、集团审计（CSA 1401）等易混编号；引用具体条文前请以官方现行文本为准。
