#!/usr/bin/env node
// 노트들의 머리말(frontmatter)을 읽어 README.md 의 MAP 구역을 다시 그린다.
//   node scripts/build-map.mjs          README 갱신
//   node scripts/build-map.mjs --check  갱신이 필요하면 exit 1 (CI 용)
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT, collectNotes, groupByCategory } from './notes.mjs';

const README = join(ROOT, 'README.md');
const START = '<!-- MAP:START -->';
const END = '<!-- MAP:END -->';
const RECENT_COUNT = 10;

const link = (n) => `[${n.title}](${encodeURI(n.path)})`;
const tagList = (tags) => tags.map((t) => `\`#${t}\``).join(' ');

function render(notes) {
  const out = [];
  const tags = new Map();
  for (const n of notes) for (const t of n.tags) tags.set(t, [...(tags.get(t) ?? []), n]);

  out.push('## 지도', '');
  out.push(`노트 ${notes.length}개 · 태그 ${tags.size}개`, '');

  for (const group of groupByCategory(notes)) {
    out.push(`### ${group.label} <sub>${group.notes.length}</sub>`, '');
    if (group.description) out.push(`> ${group.description}`, '');
    if (group.notes.length === 0) {
      out.push('_아직 없음_', '');
      continue;
    }
    for (const n of [...group.notes].sort((a, b) => a.title.localeCompare(b.title, 'ko'))) {
      const tail = [n.summary && `— ${n.summary}`, tagList(n.tags)].filter(Boolean).join(' ');
      out.push(`- ${link(n)} ${tail}`.trimEnd());
    }
    out.push('');
  }

  out.push('## 태그', '');
  const byCount = [...tags].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], 'ko'));
  for (const [tag, tagged] of byCount) {
    out.push(`- **#${tag}** (${tagged.length}) ${tagged.map(link).join(' · ')}`);
  }
  out.push('');

  out.push('## 최근 고친 노트', '');
  const recent = notes.filter((n) => n.updated).sort((a, b) => b.updated.localeCompare(a.updated));
  for (const n of recent.slice(0, RECENT_COUNT)) out.push(`- ${n.updated} ${link(n)}`);
  out.push('');

  return out.join('\n');
}

const readme = await readFile(README, 'utf8');
const startAt = readme.indexOf(START);
const endAt = readme.indexOf(END);
if (startAt === -1 || endAt === -1 || endAt < startAt) {
  console.error(`README.md 에 ${START} … ${END} 표시가 없습니다.`);
  process.exit(1);
}

const notes = await collectNotes();
const next = readme.slice(0, startAt + START.length) + '\n' + render(notes) + readme.slice(endAt);

if (process.argv.includes('--check')) {
  if (next !== readme) {
    console.error('지도가 최신이 아닙니다. node scripts/build-map.mjs 를 실행하세요.');
    process.exit(1);
  }
  console.log('지도 최신.');
} else if (next !== readme) {
  await writeFile(README, next);
  console.log(`지도 갱신: 노트 ${notes.length}개`);
} else {
  console.log('바뀐 것 없음.');
}
