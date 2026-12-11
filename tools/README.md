# 사이트 잠금 (매달 바뀌는 비밀번호)

사이트는 비밀번호로 암호화된 페이지입니다. **원본은 `src/index.html`** 이고, 수정은 항상 원본에서 합니다.
배포는 GitHub Actions(`.github/workflows/site.yml`)가 자동으로 합니다.

## 동작

| 언제 | 하는 일 |
|---|---|
| `main`에 변경이 올라올 때 | 이번 달 비밀번호로 잠가서 배포 |
| 매월 1일 09:07 (한국시간) | 새 비밀번호로 배포 + 받는 사람마다 메일 발송 |
| 매월 8일 09:07 | 다시 배포해서 지난달 비밀번호 사용 종료 (1~7일은 지난달 비밀번호도 열림) |
| 수동 실행 | Actions → 사이트 배포 → Run workflow: 배포 + 이번 달 메일 다시 보내기 |

- 비밀번호는 비밀 값(`SITE_SEED`)과 연·월로 계산합니다. 저장소에는 비밀번호가 남지 않고, 실행 기록(로그)에도 찍지 않습니다.
- 들어올 때마다(새로고침, 뒤로가기 포함) 비밀번호를 묻습니다. 기기에 기억하지 않습니다.
- 메일에 담당자별 고객 링크(`?담당=이름#비밀번호`)가 들어 있습니다. 링크로 열면 입력 없이 열립니다.

## 처음 설정 (한 번만)

1. **보내는 Gmail 준비**: 알림 전용 Gmail 계정을 권장합니다.
   1. 그 계정의 Google 계정 관리 → 보안 → 2단계 인증 켜기
   2. Google 계정 관리에서 "앱 비밀번호" 검색 → 이름(예: 설계요청서) 입력 → 만들기 → 16자리 비밀번호 복사
2. **GitHub 비밀 값 등록**: 저장소 Settings → Secrets and variables → Actions → New repository secret

   | 이름 | 값 |
   |---|---|
   | `SITE_SEED` | 아무도 모르는 긴 무작위 문자열 (30자 이상). 바꾸면 그 즉시 비밀번호가 바뀜 |
   | `MAIL_USERNAME` | 보내는 Gmail 주소 |
   | `MAIL_APP_PASSWORD` | 1-2에서 만든 16자리 앱 비밀번호 |
   | `MAIL_TO` | 받는 사람. 한 줄에 한 명씩 `이름 <메일주소>` (네이버·다음 등 아무 메일 가능) |

3. **Pages 배포 방식 변경**: Settings → Pages → Build and deployment → Source: **GitHub Actions**
4. Actions → 사이트 배포 → **Run workflow** 로 첫 배포와 첫 메일 발송

받는 사람을 바꾸려면 `MAIL_TO`만 고치고, 바로 알려야 하면 Run workflow를 누르면 됩니다.

## 주의

- 메일이 스팸함에 들어가면 "스팸 아님"으로 표시해 주세요.
- 매월 1일에 메일이 안 오면 Actions 탭에서 실패한 실행을 확인합니다. 메일만 실패해도 사이트는 새 비밀번호로 바뀌어 있습니다.
- 공개 저장소는 60일 동안 변경이 없으면 GitHub이 예약 실행을 멈출 수 있습니다. 실행할 때마다 다시 켜 두지만, 멈췄다면 Actions 탭에서 Enable workflow를 누르면 됩니다.
- `src/`, `tools/`는 저장소가 공개라 GitHub에서는 보입니다. 사이트에는 올라가지 않습니다.

## 직접 만들기 (테스트용)

```bash
SITE_PASSWORD=비밀번호[,비밀번호2] node tools/encrypt-site.mjs 출력.html
SITE_SEED=… node tools/build-site.mjs _site
```

## 파일 구성

| 파일 | 설명 |
|---|---|
| `src/index.html` | 원본 페이지 |
| `.github/workflows/site.yml` | 자동 배포·매달 교체·메일 발송 |
| `tools/build-site.mjs` | 이번 달 비밀번호로 잠긴 사이트(`_site/`) 만들기 |
| `tools/site-passwords.mjs` | 월별 비밀번호 계산 (한국시간, 유예 7일) |
| `tools/encrypt-site.mjs` | 암호화 (AES-256-GCM, PBKDF2-SHA256). 비밀번호 여러 개 가능 |
| `tools/lock-template.html` | 비밀번호 입력 화면 |
| `tools/send-mail.py` | 비밀번호 메일 발송 (Gmail) |
| `lib/` | 파일 비밀번호용 라이브러리. 사이트에서 직접 불러옴 |
| `index.html`, `_config.yml` | 예전 방식(브랜치 배포)용. Pages를 GitHub Actions로 바꾼 뒤 삭제 예정 |
