#!/usr/bin/env node
// 웹 페이지 만들기: site/index.html 과 노트 전체를 담은 notes.json 을 _site/ 에 둔다.
//   node scripts/build-site.mjs
import { mkdir, copyFile, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT, collectNotes, collectPages, groupByCategory } from './notes.mjs';

const OUT = join(ROOT, '_site');

const notes = await collectNotes();
const groups = groupByCategory(notes).map(({ folder, label, description }) => ({
  folder,
  label,
  description: description || '',
}));

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
await copyFile(join(ROOT, 'site', 'index.html'), join(OUT, 'index.html'));
await writeFile(
  join(OUT, 'notes.json'),
  JSON.stringify({
    // GitHub Actions 에서는 "owner/repo" 가 들어온다. 로컬에선 비어 있어 편집 링크가 숨는다.
    repo: process.env.GITHUB_REPOSITORY || '',
    groups,
    pages: await collectPages(),
    notes: notes.map((n) => ({ ...n, folder: n.folder || '(기타)' })),
  }),
);
console.log(`페이지 생성: 노트 ${notes.length}개 → _site/`);
