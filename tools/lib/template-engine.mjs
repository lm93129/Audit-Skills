import fs from 'node:fs';
import path from 'node:path';
import { DOMAIN_META, LABEL_TO_DOMAIN, COLD_NAMES, MERGED_SKILL_DOMAINS, MERGED_GATE_EXTRA, EXPECTED_SKILL_COUNT } from '../template-src/domains.mjs';
import { renderGate, renderCustomizeWriteback, renderColdStep0, renderColdStep1Intro, renderColdRhythm, renderColdWriteRules, renderColdStep3 } from '../template-src/snippets.mjs';

export const MONITOR_NAMES = new Set(['case-watch', 'continuous-monitor', 'control-monitor', 'deadline-watcher', 'finding-follow-up', 'policy-monitor', 'quality-watch']);

function normalize(text) { return text.replace(/\r\n/g, '\n'); }
function readText(file) { return normalize(fs.readFileSync(file, 'utf8')); }
function snippet(root, rel) { return readText(path.join(root, 'tools', 'template-src', 'snippets', rel)).trim(); }
function mark(id, body) { return '<!-- @gen:' + id + ' -->\n' + body.trim() + '\n<!-- /@gen:' + id + ' -->'; }

function applyBlock(text, id, body, legacyRange) {
  const startMark = '<!-- @gen:' + id + ' -->';
  const endMark = '<!-- /@gen:' + id + ' -->';
  const first = text.indexOf(startMark);
  if (first >= 0) {
    if (text.indexOf(startMark, first + startMark.length) >= 0) throw new Error('重复生成块标记: ' + id);
    const last = text.indexOf(endMark, first + startMark.length);
    if (last < 0) throw new Error('缺少生成块结束标记: ' + id);
    return text.slice(0, first) + mark(id, body) + text.slice(last + endMark.length);
  }
  if (!legacyRange) throw new Error('找不到旧段落以初始化生成块: ' + id);
  const range = legacyRange(text);
  if (!range) throw new Error('无法定位生成块旧范围: ' + id);
  const before = text.slice(0, range[0]).replace(/\n+$/, '\n\n');
  const after = text.slice(range[1]).replace(/^\n+/, '');
  return before + mark(id, body) + (after ? '\n\n' + after : '\n');
}

function insertOrReplaceBefore(text, id, body, anchor) {
  return applyBlock(text, id, body, (t) => {
    const i = t.indexOf(anchor);
    return i >= 0 ? [i, i] : null;
  });
}

export function canonicalProfileBody(rawTemplate) {
  let text = normalize(rawTemplate).trim();
  const h1 = text.search(/^# /m);
  if (h1 < 0) throw new Error('档案模板缺少一级标题');
  text = text.slice(h1);
  text = text.replace(/^\*本文件由 .*?\*\r?\n+/m, '');
  return text.replace(/\n{3,}/g, '\n\n').trim();
}

function domainOf(name, text) {
  if (MERGED_SKILL_DOMAINS[name]) return MERGED_SKILL_DOMAINS[name];
  for (const d of Object.keys(DOMAIN_META)) {
    if (text.includes('~/.agents/audit-profile/' + d + '/AGENTS.md')) return d;
  }
  const desc = (text.match(/^description:\s*(.+)$/m) || [])[1] || '';
  return Object.entries(LABEL_TO_DOMAIN).find(([label]) => desc.includes('【' + label + '】'))?.[1] || null;
}

function extractGateExtra(text) {
  const s = text.indexOf('## 前置：加载 Practice Profile');
  if (s < 0) return '';
  const next = text.indexOf('\n## ', s + 5);
  const sec = text.slice(s, next < 0 ? text.length : next);
  const m = sec.match(/^4\.\s+(.+)$/m);
  return m ? m[1].trim() : '';
}

function renderColdSkeleton(text, profileBody) {
  const sec = text.indexOf('### 2.1');
  if (sec < 0) throw new Error('冷启动缺少 2.1 节');
  const openTag = '```markdown\n';
  const s = text.indexOf(openTag, sec);
  if (s < 0) throw new Error('冷启动缺少 markdown 骨架围栏');
  const contentStart = s + openTag.length;
  const e = text.indexOf('\n```', contentStart);
  if (e < 0) throw new Error('冷启动骨架围栏未闭合');
  return text.slice(0, contentStart) + profileBody.trim() + text.slice(e);
}

function renderExistingSkill(root, name, raw) {
  let text = normalize(raw);
  const domain = domainOf(name, text);
  if (!domain) throw new Error('无法识别技能领域: ' + name);
  if (COLD_NAMES.has(name)) {
    const profileRaw = readText(path.join(root, 'profiles', domain, 'AGENTS.md'));
    text = renderColdSkeleton(text, canonicalProfileBody(profileRaw));
    text = applyBlock(text, 'cold-step0', renderColdStep0(domain), (t) => {
      const s = t.indexOf('## Step 0'); const e = t.indexOf('## Step 1', s);
      return s >= 0 && e > s ? [s, e] : null;
    });
    text = applyBlock(text, 'cold-step1-intro', renderColdStep1Intro(), (t) => {
      const s = t.indexOf('## Step 1');
      if (s < 0) return null;
      const m = t.slice(s).match(/^#{2,3}\s+Part 1[：:]/m);
      return m ? [s, s + m.index] : null;
    });
    text = applyBlock(text, 'cold-rhythm', renderColdRhythm(), (t) => {
      const m = t.match(/^> \*\*提问节奏\*\*.*$/m);
      return m ? [m.index, m.index + m[0].length] : null;
    });
    const s1 = text.indexOf('## Step 1'); const s2 = text.indexOf('## Step 2', s1);
    const normalizedQuestions = text.slice(s1, s2).replace(/^## Part (\d+)(：.*)$/gm, '### Part $1$2');
    text = text.slice(0, s1) + normalizedQuestions + text.slice(s2);
    text = applyBlock(text, 'cold-write-rules', renderColdWriteRules(domain), (t) => {
      const s = t.indexOf('### 2.2'); const e = t.indexOf('## Step 3', s);
      return s >= 0 && e > s ? [s, e] : null;
    });
    text = applyBlock(text, 'cold-step3', renderColdStep3(domain), (t) => {
      const s = t.indexOf('## Step 3'); return s >= 0 ? [s, t.length] : null;
    });
    return text.replace(/\n*$/, '\n');
  }

  const kind = name.endsWith('-customize') ? 'customize' : 'business';
  text = applyBlock(text, 'gate', renderGate(domain, kind, extractGateExtra(text)), (t) => {
    const s = t.indexOf('## 前置：加载 Practice Profile');
    if (s < 0) return null;
    const next = t.indexOf('\n## ', s + 5);
    return [s, next < 0 ? t.length : next + 1];
  });

  if (kind === 'customize') {
    const gateMarker = text.indexOf('<!-- @gen:gate -->');
    const gateHeading = text.indexOf('## 前置：加载 Practice Profile');
    const cut = gateMarker >= 0 ? gateMarker : gateHeading;
    if (cut < 0) throw new Error('customize 缺少门禁或门禁标记: ' + name);
    const head = text.slice(0, cut).replace(/\n+$/, '\n\n');
    return (head + [
      mark('gate', renderGate(domain, 'customize', '')),
      mark('customize-items', snippet(root, 'adjustables/' + domain + '.md')),
      mark('customize-workflow', renderCustomizeWriteback(domain))
    ].join('\n\n') + '\n').replace(/\n*$/, '\n');
  }

  if (MONITOR_NAMES.has(name)) {
    text = applyBlock(text, 'monitor-boundary', snippet(root, 'monitor-boundary.md'), (t) => {
      const s = t.indexOf('## 执行边界'); return s >= 0 ? [s, t.length] : null;
    });
  } else if (text.includes('## 输出目录') || text.includes('<!-- @gen:output -->')) {
    text = applyBlock(text, 'output', snippet(root, 'output/' + domain + '.md'), (t) => {
      const s = t.indexOf('## 输出目录'); return s >= 0 ? [s, t.length] : null;
    });
  }

  if (name === 'ic-review') {
    text = applyBlock(text, 'control-test-decision', '### Step 4：执行测试并记录结果\n\n' + snippet(root, 'control-test-decision.md'), (t) => {
      const s = t.indexOf('### Step 4：执行测试并记录结果'); const e = t.indexOf('### Step 5', s);
      return s >= 0 && e > s ? [s, e] : null;
    });
  }
  if (name === 'remediation-tracking' || name === 'finding-follow-up') {
    text = insertOrReplaceBefore(text, 'remediation-status', snippet(root, 'remediation-status.md'), '## 工作流');
  }
  return text.replace(/\n*$/, '\n');
}

function renderMergedSkill(root, name) {
  const domain = MERGED_SKILL_DOMAINS[name];
  const tpl = readText(path.join(root, 'tools', 'template-src', 'skill-templates', name + '.md'));
  let out = tpl.replace('{{GATE_BLOCK}}', mark('gate', renderGate(domain, 'business', MERGED_GATE_EXTRA[name])))
    .replace('{{OUTPUT_BLOCK}}', mark('output', snippet(root, 'output/' + domain + '.md')));
  if (out.includes('{{CONTROL_TEST_BLOCK}}')) out = out.replace('{{CONTROL_TEST_BLOCK}}', mark('control-test-decision', snippet(root, 'control-test-decision.md')));
  if (/\{\{[A-Z_]+\}\}/.test(out)) throw new Error('合并技能模板存在未解析占位符: ' + name);
  return out.replace(/\n*$/, '\n');
}

export function planBuild(rootDir) {
  const root = path.resolve(rootDir);
  const skillsDir = path.join(root, 'skills');
  const dirs = fs.readdirSync(skillsDir).filter(d => fs.statSync(path.join(skillsDir, d)).isDirectory()).sort();
  const changed = [];
  const errors = [];
  if (dirs.length !== EXPECTED_SKILL_COUNT) errors.push('技能目录数量应为 ' + EXPECTED_SKILL_COUNT + '，当前为 ' + dirs.length + '。目录合并/拆分请人工执行，构建脚本不自动删目录。');
  for (const name of dirs) {
    const file = path.join(skillsDir, name, 'SKILL.md');
    if (!fs.existsSync(file)) { errors.push('缺少 SKILL.md: ' + name); continue; }
    try {
      const before = fs.readFileSync(file, 'utf8');
      const after = MERGED_SKILL_DOMAINS[name] ? renderMergedSkill(root, name) : renderExistingSkill(root, name, before);
      if (before !== after) changed.push({ name, file, before, after });
    } catch (err) {
      errors.push(name + ': ' + err.message);
    }
  }
  return { dirs, changed, errors };
}

export function checkBuiltArtifacts(rootDir) {
  const plan = planBuild(rootDir);
  return { errors: plan.errors, stale: plan.changed.map(x => x.name) };
}
