---
title: 포트가 이미 쓰이고 있을 때
summary: EADDRINUSE — 누가 포트를 잡고 있는지 찾아서 끈다 (macOS)
tags: [macos, 터미널, 개발서버]
updated: 2026-12-07
---

# 포트가 이미 쓰이고 있을 때

## 언제 / 왜

`Error: listen EADDRINUSE: address already in use :::3000`
이전에 띄운 개발 서버가 백그라운드에 남아 있을 때 자주 난다.

## 코드

```bash
lsof -i :3000          # 누가 잡고 있나 (PID 확인)
kill <PID>             # 정상 종료 요청
kill -9 <PID>          # 그래도 안 죽으면 강제 종료
```

## 함정

- `kill -9` 는 정리 작업 없이 죽인다. 먼저 그냥 `kill` 을 해 본다.
