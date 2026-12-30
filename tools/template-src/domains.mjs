export const PROFILE_HOME = "~/.agents/audit-profile";

export const DOMAIN_META = {
  "statutory-audit": {
    prefix: "statutory", label: "法定审计", orgKind: "firm",
    cold: "statutory-cold-start-interview", customize: "statutory-customize",
    extraParam: "   - `--side <行业>`：若用户传入该参数，将行业预填到本领域档案「适用准则 → 被审计单位行业」（若该字段存在），采访中跳过行业追问。",
    customizeExample: "例如“实际执行重要性从 75% 改为 50%”→“实质性程序覆盖范围将扩大，样本量需按新参数重新评估”。",
    nextStep: "4. 如连接器可用，提议下一步试运行 `/risk-assessment` 或 `/materiality`；否则建议上传试算表后再试运行。"
  },
  "internal-audit": {
    prefix: "internal", label: "内部审计", orgKind: "corporate",
    cold: "internal-cold-start-interview", customize: "internal-customize",
    extraParam: "",
    customizeExample: "例如调整“风险分界标准”→“后续审计发现的风险定级、整改响应时限和报告分发对象可能同步变化”。",
    nextStep: "4. 可建议下一步使用 `/audit-program` 制定首份审计方案，或使用 `/process-risk-control --mapping` 梳理首个重点流程。"
  },
  "compliance-audit": {
    prefix: "compliance", label: "合规审计", orgKind: "corporate",
    cold: "compliance-cold-start-interview", customize: "compliance-customize",
    extraParam: "",
    customizeExample: "例如收紧“整改时限分级”→“高风险合规事项触发直报/升级的频率和检查节点可能增加”。",
    nextStep: "4. 可建议下一步使用 `/regulatory-checker` 建立首个业务场景的法规义务矩阵。"
  },
  "it-audit": {
    prefix: "it", label: "IT审计", orgKind: "corporate",
    cold: "it-cold-start-interview", customize: "it-customize",
    extraParam: "",
    customizeExample: "例如调整“范围偏好”→“后续 IT 审计项目的模块优先级、测试抽样范围和整改排期会随之变化”。",
    nextStep: "4. 可建议下一步使用 `/it-environment-review --itgc` 对首个关键系统执行 IT 一般控制检查。"
  },
  "forensic-audit": {
    prefix: "forensic", label: "司法会计", orgKind: "mixed",
    cold: "forensic-cold-start-interview", customize: "forensic-customize",
    extraParam: "",
    customizeExample: "例如调整“舞弊三角权重”→“后续红旗扫描的异常信号优先级和补充取证建议会相应变化”。",
    nextStep: "4. 可在用户具备真实线索时建议先用 `/red-flags` 或举报受理流程进行初筛，不主动虚构案件。"
  },
  "audit-quality": {
    prefix: "quality", label: "审计质量", orgKind: "firm",
    cold: "quality-cold-start-interview", customize: "quality-customize",
    extraParam: "",
    customizeExample: "例如调整“高风险项目触发条件”→“后续纳入项目质量复核或 EQCR 的项目范围会同步变化”。",
    nextStep: "4. 可建议下一步使用 `/independence-check` 核查当前重点项目的独立性，或用 `/documentation-qc` 试查归档底稿。"
  }
};

export const LABEL_TO_DOMAIN = Object.fromEntries(Object.entries(DOMAIN_META).map(([k, v]) => [v.label, k]));
export const COLD_NAMES = new Set(Object.values(DOMAIN_META).map(d => d.cold));
export const EXPECTED_SKILL_COUNT = 55;

export const MERGED_SKILL_DOMAINS = {
  "process-risk-control": "internal-audit",
  "it-environment-review": "it-audit"
};

export const MERGED_GATE_EXTRA = {
  "process-risk-control": "本技能重点读取：`审计方法论 → 风险评估方法`（风险分级与影响口径）、`审计发现分类`（控制缺陷定级与报告对象）及 `输出`（底稿归档路径、命名规范、报告头）。",
  "it-environment-review": "本技能重点读取：`IT 审计方法论 → 范围偏好`（ITGC/网络安全关注重点）、`缺陷分类`（缺陷定级与处理要求）、`标准证据要求`（证据形式）及 `输出`（报告风格与表头）。"
};
