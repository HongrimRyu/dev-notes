# 개발 노트

기술·코드·개발론을 한곳에 모아 두는 저장소. 아래 **지도**는 `scripts/build-map.mjs` 가 노트들의 머리말(frontmatter)을 읽어 자동으로 만든다.

## 찾는 법

- **웹 페이지**: https://hongrimryu.github.io/dev-notes/ — `/` 누르고 바로 검색, ↑↓ Enter 로 열기.
- 이 페이지에서 `Cmd+F` — 제목·한 줄 요약·태그가 모두 지도에 있다.
- GitHub 저장소 화면에서 `t` — 파일 이름으로 바로 찾기.
- GitHub 저장소 화면에서 `/` — 노트 본문까지 전체 검색.

## 쓰는 법

1. `_template.md` 를 원하는 분야 폴더에 복사한다.
2. 머리말의 `title`, `summary`, `tags`, `updated` 를 채운다.
3. 소개·로드맵 같은 고정 화면은 `pages/` 에 있다. 새 화면은 `pages/이름.md` 를 만들고 머리말에 `title`, `order` 를 적으면 위쪽 메뉴에 붙는다.
4. 푸시하면 GitHub Action 이 지도를 다시 그린다. 로컬에서 바로 보려면 `node scripts/build-map.mjs`.

<!-- MAP:START -->
## 지도

노트 2개 · 태그 5개

### 개발론 <sub>1</sub>

- [커밋은 되돌릴 수 있는 단위로](%EA%B0%9C%EB%B0%9C%EB%A1%A0/commit-unit.md) — 한 커밋 = revert 해도 나머지가 멀쩡한 변경 하나 `#git` `#협업`

### 백엔드지식 <sub>0</sub>

_아직 없음_

### 프론트지식 <sub>0</sub>

_아직 없음_

### 네트워크 <sub>0</sub>

_아직 없음_

### 보안 <sub>0</sub>

_아직 없음_

### debug <sub>1</sub>

- [포트가 이미 쓰이고 있을 때](debug/port-in-use.md) — EADDRINUSE — 누가 포트를 잡고 있는지 찾아서 끈다 (macOS) `#macos` `#터미널` `#개발서버`

## 태그

- **#개발서버** (1) [포트가 이미 쓰이고 있을 때](debug/port-in-use.md)
- **#터미널** (1) [포트가 이미 쓰이고 있을 때](debug/port-in-use.md)
- **#협업** (1) [커밋은 되돌릴 수 있는 단위로](%EA%B0%9C%EB%B0%9C%EB%A1%A0/commit-unit.md)
- **#git** (1) [커밋은 되돌릴 수 있는 단위로](%EA%B0%9C%EB%B0%9C%EB%A1%A0/commit-unit.md)
- **#macos** (1) [포트가 이미 쓰이고 있을 때](debug/port-in-use.md)

## 최근 고친 노트

- 2026-12-07 [포트가 이미 쓰이고 있을 때](debug/port-in-use.md)
- 2026-12-07 [커밋은 되돌릴 수 있는 단위로](%EA%B0%9C%EB%B0%9C%EB%A1%A0/commit-unit.md)
<!-- MAP:END -->
