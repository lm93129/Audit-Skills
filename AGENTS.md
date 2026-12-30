# 审计与合规技能包（通用 AGENTS.md）

本目录是一套跨 Agent 通用的审计与合规技能集合（改编自 [claude-for-audit](https://github.com/lm93129/claude-for-audit)，Apache-2.0），共 **55 个 `SKILL.md` 技能**（6 冷启动 + 6 参数微调 + 2 报告起草 + 34 业务技能 + 7 监控检查）与 6 套执业档案模板（另附 1 份共享机构/事务所档案模板）。
任何具备文件读取能力的 AI Agent（Claude Code、Codex、Cursor、DeepSeek Harness 等）都可以直接使用，不依赖特定厂商的插件机制。

## 1. 技能在哪里、怎么读

- 所有技能位于 `skills/<技能名>/SKILL.md`，每个技能目录只有一个 `SKILL.md`。**产物正文自包含，单独复制到宿主技能目录即可运行**，运行时不依赖仓库内的 `tools/` 或 `template-src/`。
- 本仓库的公共门禁、领域输出规则、冷启动公共段、customize 可调整项与写回流程、共享控制测试/整改状态/监控边界片段采用**构建期模板源**统一维护，再展开为上述自包含文件。技能正文中的 `<!-- @gen:... -->` 注释只是构建边界标记。
- 如果你的宿主支持 Skills 目录扫描，把 `skills/` 作为技能根目录或将其内容放入宿主的技能目录即可自动索引。
- 如果你的宿主不自动扫描技能目录，当用户提出审计相关需求时，根据 `skills/<技能名>/SKILL.md` 顶部 `description` 的描述挑选最匹配的技能，用文件读取工具读取该文件全文并严格遵循其中的工作流。
- 技能正文中出现的 `/技能名` 代表调用另一个技能；若当前环境不支持斜杠命令，直接读取对应的 `skills/<技能名>/SKILL.md` 执行即可。命令后的 `--flag`（如 `--mapping`、`--itgc`、`--planning`、`--redo`、`--check-integrations`）为该技能的运行参数；各技能声明过的参数在正文中有对应处理规则。
- **准则编号参考**：法定审计相关技能涉及中国注册会计师审计准则（CSA）编号或底稿「引用准则」字段时，如本仓库的 `references/auditing-standards/china-gaas.md` 可访问，可读取该索引对照现行准则名称与编号；引用具体条文号前仍应以官方现行文本为准。

## 2. 执业档案（Practice Profile）的读取与前置门禁（重要）

所有执业档案统一存放在用户主目录下（`~` 表示用户主目录，Windows 下如 `C:\Users\<用户名>`）：

- 共享机构/事务所档案：`~/.agents/audit-profile/company-profile.md`
- 各领域执业档案：`~/.agents/audit-profile/<领域目录>/AGENTS.md`
  - `statutory-audit`（法定审计）
  - `internal-audit`（内部审计）
  - `compliance-audit`（合规审计）
  - `it-audit`（IT 审计）
  - `forensic-audit`（司法会计 / 舞弊审计）
  - `audit-quality`（审计质量监控）

执行要求：
1. **显式按路径读取**：除 6 个冷启动技能外的全部 **49 个**非冷启动技能（业务、监控、customize），正文顶部都有统一的「前置：加载 Practice Profile」门禁块，写明了上述本领域档案与共享档案的显式路径。请使用文件读取工具按路径直读，不要依赖宿主是否自动加载 `AGENTS.md`，**也不要把本仓库 `profiles/` 下的空白模板当成用户已生效的配置**。
2. **未初始化先采访**：若本领域档案不存在，或仍含未填的必填占位标记（字面检索 `[PLACEHOLDER` 或 `[事务所名称]` 命中）→ 业务/监控技能应停止实质性工作，customize 技能暂不执行修改，引导用户先运行对应领域的冷启动技能（如 `skills/statutory-cold-start-interview/SKILL.md`）。冷启动支持 `--redo`（重跑）、`--check-integrations`（仅检查连接器状态并退出）等参数，会创建所需目录、写入本领域 `AGENTS.md` 并同步创建/补全共享的 `company-profile.md`，落盘后会自检确保零占位残留。
3. **占位标记与机构类型兼容**：`[事务所名称]` 是历史沿用的门禁统一占位检索标记；外部事务所填事务所全称，企业内部内审/合规/IT 团队填所属公司全称。企业内部团队写入共享档案时，对事务所执业资质、注册会计师人数等专属字段填“不适用”或 `0`，不得虚构事务所资质。新建共享档案前必须取得真实公司/事务所全称（不得用“未指定”作一级标题）；若本领域档案已完整而仅共享档案缺失/含占位，冷启动只补共享档案，不重问整套领域方法论。
4. **连接器三态**：`✓` 仅表示当前环境真实调用/探测成功；`⚪` 表示已配置但未实测或未获授权实测；`✗` 表示未配置、无权限或实测失败。禁止把未实测连接器标为 `✓`。
5. **局部调整**：用户只想改某个参数时，使用对应领域的 `*-customize` 技能（展示当前值、询问新值、说明影响、取得确认后只写回目标章节、重读核对零占位并展示前后对比，共享信息经确认后同步），或直接编辑对应的 `AGENTS.md`。

## 3. 命名、领域前缀与合并映射

为避免跨领域同名冲突，以下三类技能带有领域前缀：
- 冷启动采访：`statutory-` / `internal-` / `compliance-` / `it-` / `forensic-` / `quality-` + `cold-start-interview`
- 参数微调：上述前缀 + `customize`
- 报告起草：`statutory-report-drafting`（审计报告，CSA 1501~1504）与 `internal-report-drafting`（内审报告）

其余 34 个业务技能不带领域前缀（含 `process-risk-control`、`it-environment-review` 等）；另有 7 个监控检查技能（`*-watch` / `*-monitor` / `deadline-watcher` / `finding-follow-up`），**默认由用户手动触发**（如需周期自动执行，由用户自行配置宿主定时任务或系统调度器）。

以下 4 组旧技能已两两合并，旧目录不再存在：

| 旧技能名（仅作迁移识别） | 现技能与参数模式 |
|---|---|
| `process-mapping` | `/process-risk-control --mapping` |
| `risk-control-matrix` | `/process-risk-control --rcm` |
| `gc-attestation` | `/it-environment-review --itgc` |
| `cybersecurity-review` | `/it-environment-review --cyber` |

外部定时任务、脚本或用户自定义提示词若仍写旧技能名，应改为上表的新技能与对应 `--flag`。

## 4. 构建与一致性自检（维护本仓库时必守）

- **不要手改已生成片段**：`skills/*/SKILL.md` 内 `<!-- @gen:<id> -->` 到 `<!-- /@gen:<id> -->` 之间的内容由模板源自动生成，手改会被下次构建覆盖（或被 `--check` 报错）。
- 两个合并技能 `process-risk-control`、`it-environment-review` 的**整份文件**分别由 `tools/template-src/skill-templates/<名称>.md` 生成；修改它们的正文请改对应模板文件。
- 各领域的空白档案骨架以 `profiles/<领域>/AGENTS.md` 为唯一源（构建时去掉顶部 HTML 注释与“本文件由…”说明行后，内嵌到冷启动的代码块）；领域参数、公共流程和其他片段源在 `tools/template-src/`。
- 修改源文件后依次执行：`node tools/build.mjs`、`node tools/verify.mjs`。构建脚本不会自动删除技能目录。

## 5. 边界与职业操守（所有 Agent 必须遵守）

- **不虚构连接与动作**：MCP / ERP / 企查查 / 企业 IM 等接口以当前环境实际可调用的工具为准；未连接时按技能与档案中的回退方式让用户上传 Excel/CSV/PDF 或手工整理，绝不编造接口数据或声称已发送外部消息。
- **保密与权限**：司法会计与质控资料敏感，严格遵循档案中的角色权限、独立性检查和保密要求。
- **输出格式回退**：底稿与报告默认以 Markdown（.md）交付；仅在当前环境具备电子表格/Word 生成工具且用户需要时才另存 `.xlsx` / `.docx`，不因缺少 Office 工具而中断。
- **草稿而非结论**：所有产出均为工作底稿草稿或初步发现，不构成审计结论、鉴证意见、监管结论，最终判断由具备授权的专业人员作出。

安装位置建议、PowerShell 一键命令、模板源目录与完整技能映射表见 `README.md`；空白档案模板在 `profiles/`。
