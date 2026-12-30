#!/usr/bin/env node
/**
 * tools/verify.mjs — audit-skills 全量一致性校验（零外部依赖）
 * 用法：node tools/verify.mjs [--root <仓库根目录>]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOMAIN_META, EXPECTED_SKILL_COUNT, COLD_NAMES, MERGED_SKILL_DOMAINS } from './template-src/domains.mjs';
import { CONNECTOR_LEGEND, binomialCdf } from './template-src/snippets.mjs';
import { canonicalProfileBody, checkBuiltArtifacts } from './lib/template-engine.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const rootIdx = args.indexOf('--root');
const ROOT = rootIdx >= 0 ? path.resolve(args[rootIdx + 1]) : path.resolve(__dirname, '..');

const errors = [];
const warnings = [];
const ok = (cond, msg) => { if (!cond) errors.push(msg); };
const stripCodeFences = (s) => s.replace(/```[\s\S]*?```/g, '');
function extractGen(raw, id) {
  const sm = '<!-- @gen:' + id + ' -->';
  const em = '<!-- /@gen:' + id + ' -->';
  const s = raw.indexOf(sm);
  const e = s < 0 ? -1 : raw.indexOf(em, s + sm.length);
  return s >= 0 && e >= 0 ? raw.slice(s + sm.length, e).trim() : null;
}

// 1. Skill discovery & frontmatter
const skillsDir = path.join(ROOT, 'skills');
const dirs = fs.readdirSync(skillsDir).filter(d => fs.statSync(path.join(skillsDir, d)).isDirectory()).sort();
ok(dirs.length === EXPECTED_SKILL_COUNT, `技能目录数量应为 ${EXPECTED_SKILL_COUNT}，实际为 ${dirs.length}`);
const nameSet = new Set();
const bodies = new Map();
const raws = new Map();
const fmRe = /^---\n([\s\S]*?)\n---\n\n([\s\S]*)$/;
const nameRe = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

for (const d of dirs) {
  ok(nameRe.test(d), `目录名非 kebab-case: ${d}`);
  const p = path.join(skillsDir, d, 'SKILL.md');
  ok(fs.existsSync(p), `缺少 SKILL.md: ${d}`);
  if (!fs.existsSync(p)) continue;
  const raw = fs.readFileSync(p, 'utf8');
  const m = raw.match(fmRe);
  ok(!!m, `frontmatter 格式异常（要求 --- 后有空行再接正文）: ${d}`);
  if (!m) continue;
  const [, fm, body] = m;
  const keys = [...fm.matchAll(/^([a-zA-Z-]+):/gm)].map(x => x[1]);
  ok(keys.every(k => ['name', 'description', 'argument-hint'].includes(k)), `frontmatter 含非预期字段 ${d}: ${keys.join(',')}`);
  const nameM = fm.match(/^name:\s*(.+)$/m);
  ok(nameM && nameM[1].trim() === d, `name 与目录名不一致: ${d}`);
  ok(!nameSet.has(d), `name 重复: ${d}`);
  nameSet.add(d);
  const descM = fm.match(/^description:\s*(.+)$/m);
  ok(descM && descM[1].trim().length > 10, `description 过短或缺失: ${d}`);
  ok(!/\r/.test(raw), `含 CRLF 换行: ${d}`);
  bodies.set(d, body);
  raws.set(d, raw);
  ok(!/CLAUDE\.md|~\/\.claude|\.dsh/i.test(raw), `含旧平台路径残留: ${d}`);
  ok(!/undefined/.test(raw), `含 undefined 字样: ${d}`);
  ok(!/插件/.test(raw), `技能正文含“插件”旧表述: ${d}`);
}

// 2. Cross references & flags
for (const [d, body] of bodies) {
  for (const m of body.matchAll(/(?<![\w/.:-])\/([a-z][a-z0-9-]*)(?![\w-])/g)) {
    ok(nameSet.has(m[1]), `无效 /技能名 引用 /${m[1]} 出现在 ${d}`);
  }
  ok(!/\b(?:statutory-audit|internal-audit|compliance-audit|it-audit|forensic-audit|audit-quality):[a-z0-9-]+/.test(body), `残留 plugin:skill 命名空间引用: ${d}`);
  const fm = raws.get(d).match(fmRe)[1];
  const hintM = fm.match(/^argument-hint:\s*["']?(.*?)["']?$/m);
  if (hintM) {
    const flags = [...new Set([...hintM[1].matchAll(/--[a-z][a-z-]+/g)].map(x => x[0]))];
    for (const f of flags) ok(body.includes(f), `argument-hint 声明的 ${f} 在正文未处理: ${d}`);
  }
}

// 3. Domain mapping & gate blocks
const labelToDomain = Object.fromEntries(Object.entries(DOMAIN_META).map(([k, v]) => [v.label, k]));
const coldStartNames = COLD_NAMES;
let nonColdCount = 0;
for (const [d, body] of bodies) {
  const descLine = raws.get(d).match(/^description:\s*(.+)$/m)[1];
  const domain = Object.entries(labelToDomain).find(([label]) => descLine.includes(`【${label}】`))?.[1];
  ok(!!domain, `description 缺少领域标签【...】: ${d}`);
  if (!domain) continue;
  const meta = DOMAIN_META[domain];
  const csName = `${meta.prefix}-cold-start-interview`;
  if (coldStartNames.has(d)) {
    ok(body.includes(`~/.agents/audit-profile/${domain}/AGENTS.md`), `冷启动缺少本领域档案写入/读取路径: ${d}`);
    ok(body.includes('~/.agents/audit-profile/company-profile.md'), `冷启动缺少 company-profile.md 处理: ${d}`);
    ok(body.includes('--check-integrations') && body.includes('--redo'), `冷启动 Step 0 缺少参数处理: ${d}`);
    ok(body.includes('```markdown\n#'), `冷启动缺少内嵌档案结构骨架: ${d}`);
    ok(body.includes('落盘自检'), `冷启动缺少落盘自检: ${d}`);
    const outside = stripCodeFences(body);
    ok((outside.match(/^#{2,3}\s+Part 0/gm) || []).length === 1, `冷启动 Part 0 应唯一且位于采访段: ${d}`);
    ok(outside.includes(CONNECTOR_LEGEND), `冷启动缺少统一连接器三态图例: ${d}`);
    ok(outside.includes("所属公司/事务所全称") && outside.includes("仅补全共享档案") && body.includes("不含「未指定」字样"), `冷启动缺少机构全称必问或共享档案补全分支: ${d}`);
    ok(!outside.includes('执业 CPA 用初步审计发现头'), `冷启动仍串用法定审计 CPA 表头规则: ${d}`);
  } else {
    nonColdCount++;
    const gateCount = (body.match(/## 前置：加载 Practice Profile/g) || []).length;
    ok(gateCount === 1, `${d} 应恰好含 1 个前置门禁块，实际 ${gateCount}`);
    ok(body.includes(`~/.agents/audit-profile/${domain}/AGENTS.md`), `${d} 门禁块未写本领域显式档案路径`);
    ok(body.includes('~/.agents/audit-profile/company-profile.md'), `${d} 门禁块未写共享档案路径`);
    ok(body.includes(csName), `${d} 门禁块未指向对应冷启动 ${csName}`);
  }
}
ok(nonColdCount === 49, `非冷启动技能应为 49 个，实际为 ${nonColdCount}`);

// 4. Templates vs cold-start embedded skeleton & placeholders
for (const [domain, meta] of Object.entries(DOMAIN_META)) {
  const p = path.join(ROOT, 'profiles', domain, 'AGENTS.md');
  ok(fs.existsSync(p), `缺少档案模板: ${p}`);
  if (!fs.existsSync(p)) continue;
  const tpl = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  const csRaw = raws.get(`${meta.prefix}-cold-start-interview`) || '';
  const s21 = csRaw.indexOf('### 2.1');
  const open = csRaw.indexOf('```markdown\n', s21);
  const close = open >= 0 ? csRaw.indexOf('\n```', open + 12) : -1;
  const skeleton = open >= 0 && close > open ? csRaw.slice(open + 12, close).trim() : '';
  ok(!!skeleton && skeleton === canonicalProfileBody(tpl), `冷启动内嵌骨架与 profiles 模板正文不一致（应运行 node tools/build.mjs）: ${domain}`);
  const csIdx = (csRaw.match(/```markdown\n/g) || []).length;
  ok(csIdx === 1, `冷启动应恰好有 1 个 markdown 档案骨架代码块: ${domain}`);
  const connStart = tpl.indexOf('## 可用连接器');
  const connRest = connStart >= 0 ? tpl.slice(connStart + 2) : '';
  const nextSec = connRest.search(/\n(?:---|## )/);
  const connSec = nextSec >= 0 ? connRest.slice(0, nextSec) : connRest;
  ok(connSec.includes('[✓/⚪/✗]') && connSec.includes(CONNECTOR_LEGEND) && !connSec.includes('[✓/✗]'), `模板连接器表未统一使用三态及图例: ${domain}`);
  const comments = tpl.match(/<!--[\s\S]*?-->/g) || [];
  for (const c of comments) {
    ok(!c.includes('[PLACEHOLDER') && !c.includes('[事务所名称]'), `模板 HTML 注释含会触发误判的字面占位符: ${domain}`);
  }
  ok(!tpl.includes('2024-11-01') && !tpl.includes('2025-03-15'), `模板含写死的历史日期: ${domain}`);
  ok(!tpl.includes('undefined'), `模板含 undefined: ${domain}`);
}
const cp = fs.readFileSync(path.join(ROOT, 'profiles', 'company-profile.md'), 'utf8');
ok(!cp.slice(cp.indexOf('\n') + 1).includes('（company-profile.md 模板）'), 'company-profile 模板存在重复一级标题');
ok(cp.includes('机构/事务所名称（中文）') && cp.includes('不适用'), 'company-profile 模板未兼容企业内部机构字段');

// 5. Referenced sections actually exist in profiles
const requiredSections = {
  'statutory-audit': ['### 重要性水平', '### 审计策略', '### 实质性程序策略', '### 分析性复核', '### 抽样方法', '### 适用准则', '### 关键审计事项', '## 函证策略', '## 三级复核结构', '## 审计报告', '## 底稿格式', '## 截止日记事', '可接受偏差率'],
  'internal-audit': ['### 审计类型偏好', '### 风险评估方法', '### 审计发现分类', '### 可用分析工具', '**报告风格：**', '**报告分发范围：**', '**整改台账路径：**'],
  'forensic-audit': ['### 舞弊三角模型（Fraud Triangle）权重', '### 调查证据标准', '### 常用分析工具', '### 电子取证与证据保存', '### 举报制度'],
  'it-audit': ['### 缺陷分类', '### 标准证据要求'],
  'compliance-audit': ['### 整改与升级标准', '## 重点制度清单'],
  'audit-quality': ['### 复核层级', '### 归档与签发要求'],
};
for (const [domain, list] of Object.entries(requiredSections)) {
  const tpl = fs.readFileSync(path.join(ROOT, 'profiles', domain, 'AGENTS.md'), 'utf8');
  for (const sec of list) ok(tpl.includes(sec), `模板缺少被引用的章节/字段「${sec}」(${domain})`);
}

// 6. Reference index integrity
const gaasPath = path.join(ROOT, 'references', 'auditing-standards', 'china-gaas.md');
ok(fs.existsSync(gaasPath), '缺少 references/auditing-standards/china-gaas.md');
if (fs.existsSync(gaasPath)) {
  const gaas = fs.readFileSync(gaasPath, 'utf8');
  for (const m of gaas.matchAll(/`([a-z0-9-]+)`/g)) {
    if (!m[1].includes('-') && m[1] !== 'sampling') continue;
    ok(nameSet.has(m[1]), `china-gaas.md 引用了不存在的技能名: ${m[1]}`);
  }
  ok(!gaas.includes('audit-quality/') && !gaas.includes('forensic-audit |'), 'china-gaas.md 残留旧插件目录名');
  ok(!/\|\s*CSA 1310 号\s*\|\s*审计抽样/.test(gaas), 'china-gaas.md 中审计抽样编号仍为错误的 CSA 1310');
  ok(!/CSA 1240/.test(raws.get('journal-entry-testing') || ''), 'journal-entry-testing 仍引用错误的 CSA 1240');
}

// 7. Build-source synchronization & merged skill boundaries
const built = checkBuiltArtifacts(ROOT);
for (const e of built.errors) errors.push('模板构建检查失败: ' + e);
for (const name of built.stale) errors.push(`技能正文未与模板源同步，请运行 node tools/build.mjs: ${name}`);
for (const oldName of ['process-mapping', 'risk-control-matrix', 'gc-attestation', 'cybersecurity-review']) {
  ok(!nameSet.has(oldName), `已合并的旧技能目录仍存在: ${oldName}`);
  for (const [d, body] of bodies) ok(!body.includes(oldName), `${d} 正文仍引用已合并旧技能名 ${oldName}`);
}
for (const merged of Object.keys(MERGED_SKILL_DOMAINS)) ok(nameSet.has(merged), `缺少合并后的新技能: ${merged}`);

// 8. Conflict-fix regression checks
for (const [d, body] of bodies) {
  if (d.endsWith('-customize')) {
    ok(body.includes('## 可调整项') && !body.includes('**可调整项：**'), `${d} 可调整项标题不规范: ${d}`);
    for (const phrase of ['取得用户确认后', '仅修改目标章节', '重新读取该档案文件', '修改前后的值对比', '## 共享信息提醒']) {
      ok(body.includes(phrase), `customize 缺少统一写回要素「${phrase}」: ${d}`);
    }
    ok((body.match(/^## 修改方式/gm) || []).length === 1, `customize 修改方式章节应唯一: ${d}`);
    const items = extractGen(raws.get(d), 'customize-items') || '';
    ok(items.split('\n').filter(l => l.startsWith('- ')).length >= 6, `${d} 可调整项清单过短或丢失`);
  }
}
ok(binomialCdf(45, 0, 0.05) <= 0.10 && binomialCdf(77, 1, 0.05) <= 0.10 && binomialCdf(75, 2, 0.05) > 0.25, '抽样二项分布风险自检失败');
const samp = bodies.get('sampling') || '';
ok(samp.includes('n = 77，c = 1') && samp.includes('26.97%') && samp.includes('P(X ≤ c | p = TDR) ≤ AR'), 'sampling 未写入精确属性抽样示例与反例');
ok(!samp.includes('建议样本量：75 笔') && !samp.includes('样本间隔 = (TM - EM)'), 'sampling 仍含错误的旧样本量或 MUS 公式');
const ctSnippet = fs.readFileSync(path.join(ROOT, 'tools/template-src/snippets/control-test-decision.md'), 'utf8').trim();
ok((bodies.get('ic-review') || '').includes(ctSnippet) && (bodies.get('process-risk-control') || '').includes(ctSnippet), 'ic-review 与 process-risk-control 的控制测试偏差判定不一致');
ok(!(bodies.get('ic-review') || '').includes('| 25 笔 |'), 'ic-review 仍硬编码 25 笔样本量');
const remStatus = extractGen(raws.get('remediation-tracking') || '', 'remediation-status');
ok(!!remStatus && remStatus === extractGen(raws.get('finding-follow-up') || '', 'remediation-status'), '整改台账与定期跟踪的状态/关闭口径块不一致');
ok(!(bodies.get('finding-follow-up') || '').includes('已完成 N/10'), 'finding-follow-up 仍使用三态进度口径');
ok(!(bodies.get('data-analytics') || '').includes('`--refresh` 或后续监控调用'), 'data-analytics --refresh 仍与持续监控规则执行混用');
const cmBoundary = extractGen(raws.get('continuous-monitor') || '', 'monitor-boundary');
ok(!!cmBoundary, 'continuous-monitor 缺少统一监控执行边界块');
for (const mName of ['case-watch', 'control-monitor', 'deadline-watcher', 'finding-follow-up', 'policy-monitor', 'quality-watch']) {
  ok(extractGen(raws.get(mName) || '', 'monitor-boundary') === cmBoundary, `监控执行边界块不一致: ${mName}`);
}

if (warnings.length) console.warn('Warnings:\n' + warnings.map(w => ' - ' + w).join('\n'));
if (errors.length) {
  console.error(`校验失败：共 ${errors.length} 个问题`);
  for (const e of errors) console.error('  ✗ ' + e);
  process.exit(1);
}
console.log(`全部校验通过：${dirs.length} 个技能（6 冷启动 + ${nonColdCount} 非冷启动），模板构建同步/内嵌骨架/连接器三态/参数门禁/抽样与状态回归/准则索引一致。`);
