#!/usr/bin/env node
// 노트들의 머리말(frontmatter)을 읽어 README.md 의 MAP 구역을 다시 그린다.
//   node scripts/build-map.mjs          README 갱신
//   node scripts/build-map.mjs --check  갱신이 필요하면 exit 1 (CI 용)
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const README = join(ROOT, 'README.md');
const START = '<!-- MAP:START -->';
const END = '<!-- MAP:END -->';
const SKIP_DIRS = new Set(['.git', '.github', 'node_modules', 'scripts']);
const RECENT_COUNT = 10;

// 분야 폴더 → 지도에 보일 이름과 설명. 여기 적힌 순서대로 지도에 나온다.
// 여기 없는 폴더도 지도에는 나오되, 폴더 이름 그대로 맨 뒤에 붙는다.
// 문자열('개발론') 또는 { folder, label, description } 객체로 적는다.
const CATEGORIES = ['개발론', '백엔드지식', '프론트지식', '네트워크', '보안'];

async function collectNotes(dir) {
  const notes = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') && entry.isDirectory()) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) notes.push(...(await collectNotes(full)));
    } else if (
      entry.name.endsWith('.md') &&
      !entry.name.startsWith('_') &&
      entry.name.toLowerCase() !== 'readme.md'
    ) {
      notes.push(await readNote(full));
    }
  }
  return notes;
}

function parseFrontmatter(text) {
  const match = text.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!match) return { data: {}, body: text };
  const data = {};
  for (const line of match[1].split('\n')) {
    const kv = line.match(/^([\w-]+):\s*(.*)$/);
    if (!kv) continue;
    const [, key, raw] = kv;
    const value = raw.trim();
    data[key] =
      value.startsWith('[') && value.endsWith(']')
        ? value.slice(1, -1).split(',').map(unquote).filter(Boolean)
        : unquote(value);
  }
  return { data, body: text.slice(match[0].length) };
}

const unquote = (s) => s.trim().replace(/^["']|["']$/g, '');

async function readNote(file) {
  const text = (await readFile(file, 'utf8')).replace(/\r\n/g, '\n');
  const { data, body } = parseFrontmatter(text);
  const path = relative(ROOT, file).split(sep).join('/');
  const parts = path.split('/');
  const lines = body.split('\n').map((l) => l.trim());
  return {
    path,
    folder: parts.length > 1 ? parts[0] : '',
    title: data.title || lines.find((l) => l.startsWith('# '))?.slice(2) || parts.at(-1).replace(/\.md$/, ''),
    summary: data.summary || lines.find((l) => l && !l.startsWith('#') && !l.startsWith('```')) || '',
    tags: Array.isArray(data.tags) ? data.tags : data.tags ? [data.tags] : [],
    updated: data.updated || '',
  };
}

const link = (n) => `[${n.title}](${encodeURI(n.path)})`;
const tagList = (tags) => tags.map((t) => `\`#${t}\``).join(' ');

function groupByCategory(notes) {
  // '개발론' 처럼 문자열만 적으면 폴더 이름 = 지도에 보일 이름
  const normalized = CATEGORIES.map((c) => (typeof c === 'string' ? { folder: c, label: c } : c));
  const known = new Map(normalized.map((c) => [c.folder, { ...c, notes: [] }]));
  const extra = new Map();
  for (const note of notes) {
    const folder = note.folder || '(기타)';
    const group = known.get(folder) ?? extra.get(folder) ?? { folder, label: folder, notes: [] };
    if (!known.has(folder)) extra.set(folder, group);
    group.notes.push(note);
  }
  const sortedExtra = [...extra.values()].sort((a, b) => a.folder.localeCompare(b.folder));
  return [...known.values(), ...sortedExtra];
}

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

const notes = await collectNotes(ROOT);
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
