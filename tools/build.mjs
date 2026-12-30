#!/usr/bin/env node
/** 从 tools/template-src 与 profiles/ 生成自包含 SKILL.md。用法：node tools/build.mjs [--check] */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { planBuild } from './lib/template-engine.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checkOnly = process.argv.includes('--check');
const plan = planBuild(root);
if (plan.errors.length) {
  for (const e of plan.errors) console.error('✗ ' + e);
  process.exit(1);
}
if (checkOnly) {
  if (plan.changed.length) {
    console.error('以下技能未按模板源同步，请运行 node tools/build.mjs：\n  - ' + plan.changed.map(x => x.name).join('\n  - '));
    process.exit(1);
  }
  console.log('构建产物已是最新：' + plan.dirs.length + ' 个自包含技能与模板源一致。');
} else {
  for (const item of plan.changed) fs.writeFileSync(item.file, item.after, 'utf8');
  console.log('已更新 ' + plan.changed.length + ' / ' + plan.dirs.length + ' 个 SKILL.md（未列出的保持不变）。');
}
