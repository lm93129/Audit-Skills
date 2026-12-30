#!/usr/bin/env node
/**
 * tools/convert.mjs — 从上游 claude-for-audit 原仓库生成初始技能骨架（一次性迁移工具）
 *
 * 安全约束：
 *  - 必须显式传入 --src <上游仓库根目录>（含 statutory-audit/ 等 6 个子目录）。
 *  - 默认输出到本仓库下 build/audit-skills/，绝不默认覆盖当前已修复的项目目录。
 *  - 不执行 rmSync 清空目录；不覆盖目标目录已有的 README.md 与 AGENTS.md。
 *  - 若目标目录已是“已修复版本”（技能内含统一 Practice Profile 门禁块），默认拒绝覆盖，除非显式传 --force。
 *  - 注意：本脚本生成的是上游初始转换结果；若要对上游新版本做同步，请输出到临时目录后运行
 *    `node tools/verify.mjs --root <目标目录>` 并与当前已修复版本做差异合并，切勿直接覆盖。
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const out = {};
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--force') out.force = true;
    else if (a.startsWith('--')) { out[a.slice(2)] = argv[++i]; }
  }
  return out;
}
const args = parseArgs(process.argv);
if (!args.src) {
  console.error('用法: node tools/convert.mjs --src <上游claude-for-audit目录> [--out <输出目录>] [--force]');
  process.exit(2);
}
const SRC = path.resolve(args.src);
const OUT = path.resolve(args.out || path.join(REPO_ROOT, 'build', 'audit-skills'));

if (!fs.existsSync(path.join(SRC, 'statutory-audit', 'skills'))) {
  console.error('源目录看起来不是上游 claude-for-audit 仓库根目录: ' + SRC);
  process.exit(2);
}
if (fs.existsSync(path.join(OUT, 'skills', 'materiality', 'SKILL.md'))) {
  const existing = fs.readFileSync(path.join(OUT, 'skills', 'materiality', 'SKILL.md'), 'utf8');
  if (existing.includes('## 前置：加载 Practice Profile') && !args.force) {
    console.error('拒绝覆盖已包含手工修复与统一门禁的目录：' + OUT);
    console.error('请改用临时目录 --out ./build/sync-test 生成后做差异合并，或确认了解后果后加 --force。');
    process.exit(2);
  }
}

let YAML;
try {
  YAML = await import('yaml');
} catch {
  console.error('缺少 yaml 依赖。请先在临时目录或本仓库执行 `npm install --no-save yaml`（或 `pnpm add -D yaml`）后重试。');
  process.exit(1);
}
const yamlParse = YAML.parse || YAML.default?.parse;
const yamlStringify = YAML.stringify || YAML.default?.stringify;

const PROFILE_HOME = '~/.agents/audit-profile';
const PLUGIN_ORDER = ['statutory-audit', 'internal-audit', 'compliance-audit', 'it-audit', 'forensic-audit', 'audit-quality'];
const PLUGIN_INFO = {
  'statutory-audit':   { short: 'statutory-',  label: '【法定审计】', zh: '法定审计' },
  'internal-audit':    { short: 'internal-',   label: '【内部审计】', zh: '内部审计' },
  'compliance-audit':  { short: 'compliance-', label: '【合规审计】', zh: '合规审计' },
  'it-audit':          { short: 'it-',         label: '【IT审计】',   zh: 'IT 审计' },
  'forensic-audit':    { short: 'forensic-',   label: '【司法会计】', zh: '司法会计/舞弊审计' },
  'audit-quality':     { short: 'quality-',    label: '【审计质量】', zh: '审计质量' },
};
const COLLIDING = new Set(['cold-start-interview', 'customize', 'report-drafting']);
const SKILL_NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function splitFrontmatter(raw) {
  const m = raw.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) throw new Error('Missing YAML frontmatter');
  return { data: yamlParse(m[1]), body: m[2].trim() };
}

const skills = [];
for (const plugin of PLUGIN_ORDER) {
  const sRoot = path.join(SRC, plugin, 'skills');
  const dirs = fs.readdirSync(sRoot, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort();
  for (const dir of dirs) {
    const raw = fs.readFileSync(path.join(sRoot, dir, 'SKILL.md'), 'utf8');
    const { data, body } = splitFrontmatter(raw);
    if (data.name !== dir) throw new Error('name mismatch ' + plugin + '/' + dir);
    const newName = COLLIDING.has(data.name) ? PLUGIN_INFO[plugin].short + data.name : data.name;
    skills.push({ plugin, origName: data.name, newName, desc: String(data.description).trim(), argumentHint: data['argument-hint'] ?? null, body });
  }
}

const origNameSet = new Set(skills.map(s => s.origName));
const lookupByPluginOrig = new Map(skills.map(s => [s.plugin + ':' + s.origName, s]));
const warnings = [];

function transformText(input, pluginCtx) {
  let text = input.replaceAll('~/.claude/plugins/config/claude-for-audit', PROFILE_HOME);
  text = text.replaceAll('~/.dsh/audit-profile', PROFILE_HOME);
  text = text.replaceAll('CLAUDE.md', 'AGENTS.md');
  text = text.replace(/所有插件共享/g, '所有领域共享').replace(/所有 6 个插件/g, '全部 6 个审计领域').replace(/6 个插件/g, '6 个审计领域');
  text = text.replace(/\/([a-z][a-z0-9-]*):([a-z][a-z0-9-]*)/g, (m, p, s) => {
    const found = lookupByPluginOrig.get(p + ':' + s);
    if (found) return '/' + found.newName;
    warnings.push('Unknown plugin:skill ref ' + m + ' in ' + pluginCtx);
    return m;
  });
  text = text.replace(/(?<![\w/.:-])\/([a-z][a-z0-9-]*)(?![\w-])/g, (m, s) => {
    if (!origNameSet.has(s)) return m;
    if (COLLIDING.has(s)) return '/' + PLUGIN_INFO[pluginCtx].short + s;
    return m;
  });
  text = text.replace(/(?<![\w/.:-])cold-start-interview(?![\w-])/g, () => PLUGIN_INFO[pluginCtx].short + 'cold-start-interview');
  text = text.replace(/(?<![\w/.:-])customize(?![\w-])/g, () => PLUGIN_INFO[pluginCtx].short + 'customize');
  return text;
}

for (const s of skills) {
  s.bodyOut = transformText(s.body, s.plugin);
  s.descOut = (PLUGIN_INFO[s.plugin].label + s.desc.replace(/\s+/g, ' ')).replace(/。 /g, '。').replace(/在插件首次使用/g, '在本领域首次使用').trim();
}

const agents = [];
for (const plugin of PLUGIN_ORDER) {
  const aDir = path.join(SRC, plugin, 'agents');
  if (!fs.existsSync(aDir)) continue;
  for (const f of fs.readdirSync(aDir).filter(f => f.endsWith('.md')).sort()) {
    const raw = fs.readFileSync(path.join(aDir, f), 'utf8');
    const { data, body } = splitFrontmatter(raw);
    agents.push({ plugin, origName: data.name, newName: data.name, desc: String(data.description).replace(/\s+/g, ' ').trim(), body });
  }
}

const allNames = new Set(skills.map(s => s.newName));
for (const a of agents) {
  if (allNames.has(a.newName)) throw new Error('Skill name collision: ' + a.newName);
  allNames.add(a.newName);
  let bodyOut = transformText(a.body, a.plugin);
  bodyOut = bodyOut.replace('## 调度', '## 建议执行频率\n\n> 本技能默认按需手动触发（直接说明需求，或在支持斜杠命令的 Agent 中输入 `/' + a.newName + '`）；如需按以下周期自动执行，可配置宿主 Agent 的定时任务或系统调度器定期调用本技能。\n');
  bodyOut += '\n\n## 执行边界\n\n- 本技能只做检查与汇总，不擅自修改 Practice Profile 或业务台账原始数据。\n- 仅在当前环境确实提供企业 IM 发送工具时，经用户确认后才执行发送；否则将提醒文本整理在回复中供用户手工转发，不声称已代为发送。\n';
  bodyOut = bodyOut.replace(/^# (.+?) Agent$/m, '# $1（监控技能）');
  a.bodyOut = bodyOut;
  a.descOut = (PLUGIN_INFO[a.plugin].label + '监控检查技能（默认手动触发，可配置定时任务）：' + a.desc).replace(/。 /g, '。').replace(/默认每周运行一次。/, '建议每周检查一次。').replace(/默认每月运行一次。/, '建议每月检查一次。');
  a.argumentHint = null;
}

// 只创建/覆盖子目录，绝不 rmSync(OUT)，绝不删除 README.md 与 AGENTS.md
fs.mkdirSync(path.join(OUT, 'skills'), { recursive: true });
for (const item of [...skills, ...agents]) {
  const dir = path.join(OUT, 'skills', item.newName);
  fs.mkdirSync(dir, { recursive: true });
  const fmObj = { name: item.newName, description: item.descOut };
  if (item.argumentHint) fmObj['argument-hint'] = item.argumentHint;
  const fmYaml = yamlStringify(fmObj, { lineWidth: 0 }).trimEnd();
  fs.writeFileSync(path.join(dir, 'SKILL.md'), '---\n' + fmYaml + '\n---\n\n' + item.bodyOut.trim() + '\n', 'utf8');
}

fs.mkdirSync(path.join(OUT, 'profiles'), { recursive: true });
const tplSrc = path.join(SRC, 'references', 'firm-profile-template.md');
if (fs.existsSync(tplSrc)) {
  let firmTpl = fs.readFileSync(tplSrc, 'utf8');
  firmTpl = firmTpl.replaceAll('~/.claude/plugins/config/claude-for-audit', PROFILE_HOME).replaceAll('CLAUDE.md', 'AGENTS.md').replace(/6 个插件/g, '6 个审计领域');
  fs.writeFileSync(path.join(OUT, 'profiles', 'company-profile.md'), firmTpl, 'utf8');
}
for (const plugin of PLUGIN_ORDER) {
  const rawPath = path.join(SRC, plugin, 'CLAUDE.md');
  if (!fs.existsSync(rawPath)) continue;
  const stripped = fs.readFileSync(rawPath, 'utf8').replace(/^\s*<!--[\s\S]*?-->\s*/, '');
  const csSkill = PLUGIN_INFO[plugin].short + 'cold-start-interview';
  const custSkill = PLUGIN_INFO[plugin].short + 'customize';
  const linesH = [
    '<!--',
    '本文件正式存放路径：' + PROFILE_HOME + '/' + plugin + '/AGENTS.md',
    '共享公司档案路径：' + PROFILE_HOME + '/company-profile.md',
    '规则：不存在或含未填占位值时，先运行 /' + csSkill + '（局部调整用 /' + custSkill + '）。',
    '-->'
  ].join('\n');
  let body = transformText(stripped, plugin);
  body = body.split('\n').map(l => (l.includes('**') || l.startsWith('|')) ? l : l.replaceAll('[PLACEHOLDER]', 'PLACEHOLDER 占位标记')).join('\n'); // 仅清洗非字段说明行，保留字段占位值
  body = body.replace(/谁在用这个插件/g, '使用角色与权限').replace(/本插件/g, '本领域技能');
  const pDir = path.join(OUT, 'profiles', plugin);
  fs.mkdirSync(pDir, { recursive: true });
  fs.writeFileSync(path.join(pDir, 'AGENTS.md'), linesH + '\n\n' + body.trim() + '\n', 'utf8');
}

const refDir = path.join(OUT, 'references', 'auditing-standards');
fs.mkdirSync(refDir, { recursive: true });
const gaasSrc = path.join(SRC, 'references', 'auditing-standards', 'china-gaas.md');
if (fs.existsSync(gaasSrc)) fs.copyFileSync(gaasSrc, path.join(refDir, 'china-gaas.md'));
if (fs.existsSync(path.join(SRC, 'LICENSE'))) fs.copyFileSync(path.join(SRC, 'LICENSE'), path.join(OUT, 'LICENSE'));

fs.writeFileSync(path.join(OUT, 'build-report.json'), JSON.stringify({
  generatedAt: new Date().toISOString(), src: SRC,
  skills: skills.map(s => s.plugin + ':' + s.origName + ' -> ' + s.newName),
  agents: agents.map(a => a.newName), warnings
}, null, 2), 'utf8');

console.log('已生成初始转换文件到:', OUT, '(共', allNames.size, '个技能)');
console.log('提示：README.md 与 AGENTS.md 未被改动；初始转换结果需合并本仓库的门禁/章节修复并通过 node tools/verify.mjs 校验后使用。');
