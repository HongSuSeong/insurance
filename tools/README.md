# 사이트 잠금 (비밀번호)

사이트(`index.html`)는 비밀번호로 암호화된 페이지입니다. **원본은 `src/index.html`** 이고, 수정은 항상 원본에서 합니다.

## 원본을 고친 뒤

```bash
SITE_PASSWORD=비밀번호 node tools/encrypt-site.mjs
```

새로 만들어진 `index.html`과 `src/index.html`을 같이 커밋합니다.
비밀번호는 저장소에 넣지 않습니다. 비밀번호는 담당자에게 확인하세요.

## 주의

- 루트의 `index.html`을 원본 파일로 덮어쓰면(예: GitHub 웹에서 업로드) 잠금이 풀린 채로 배포됩니다.
- `src/`, `tools/`는 `_config.yml`의 `exclude`로 사이트에 올라가지 않습니다. 다만 저장소가 공개라서 GitHub에서는 보입니다.
- 들어올 때마다(새로고침, 뒤로가기 포함) 비밀번호를 묻습니다. 기기에 기억하지 않습니다.
- 링크 끝에 `#비밀번호`를 붙이면 입력 없이 열립니다.
  - 예: `https://…/insurance/?담당=홍길동#123456`

## 파일 구성

| 파일 | 설명 |
|---|---|
| `src/index.html` | 원본 페이지 |
| `index.html` | 배포용. 암호화된 원본 + 비밀번호 입력 화면 |
| `tools/lock-template.html` | 비밀번호 입력 화면 틀 |
| `tools/encrypt-site.mjs` | 암호화 스크립트 (AES-256-GCM, PBKDF2-SHA256) |
| `lib/` | 파일 비밀번호용 라이브러리. 사이트에서 직접 불러옴 |
