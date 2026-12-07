// 노트 읽기 공용 모듈: README 지도(build-map)와 웹 페이지(build-site)가 같이 쓴다.
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
// pages/ 는 노트가 아니라 소개·로드맵 같은 고정 화면이라 지도에서 뺀다 (collectPages 로 따로 읽음)
const SKIP_DIRS = new Set(['.git', '.github', 'node_modules', 'scripts', 'site', '_site', 'pages']);
const PAGES_DIR = join(ROOT, 'pages');

// 분야 폴더 → 지도에 보일 이름과 설명. 여기 적힌 순서대로 지도에 나온다.
// 여기 없는 폴더도 지도에는 나오되, 폴더 이름 그대로 맨 뒤에 붙는다.
// 문자열('개발론') 또는 { folder, label, description } 객체로 적는다.
export const CATEGORIES = ['개발론', '백엔드지식', '프론트지식', '네트워크', '보안'];

export async function collectNotes(dir = ROOT) {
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
    body,
  };
}

// pages/*.md → 위쪽 메뉴에 붙는 화면들. 머리말의 order 순서로 나온다.
export async function collectPages() {
  let entries;
  try {
    entries = await readdir(PAGES_DIR, { withFileTypes: true });
  } catch {
    return [];
  }
  const pages = [];
  for (const e of entries) {
    if (!e.isFile() || !e.name.endsWith('.md') || e.name.startsWith('_')) continue;
    const text = (await readFile(join(PAGES_DIR, e.name), 'utf8')).replace(/\r\n/g, '\n');
    const { data, body } = parseFrontmatter(text);
    const slug = e.name.replace(/\.md$/, '');
    pages.push({ slug, path: `pages/${e.name}`, title: data.title || slug, order: Number(data.order) || 99, body });
  }
  return pages.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
}

export function groupByCategory(notes) {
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
