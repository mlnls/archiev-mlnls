@@ problem
slide: 23
headline: 레포 네 개에 흩어진 환경변수·워크플로우·히스토리
lead: 마켓:D 팀이 네 레포를 오가며 고치는데, 설정도 배포도 기록도 레포마다 달랐습니다.

| | 소비자 웹뷰 (DongGeunMarketWeb) | 소비자 앱 (DongGeunMarketApp) | 관리자 (DongGeunMarketAdmin) | 사전가입 (DongGeunMarket-Pre-SignUP) |
| --- | --- | --- | --- | --- |
| 환경변수 | **시크릿 14개** VITE_REACT_APP_API_URL | **시크릿 10개** EXPO_PUBLIC_API_URL | **시크릿 9개** VITE_REACT_APP_API_URL | **시크릿 없음** API 주소를 코드에 직접 작성 |
| 워크플로우 | **yml 3개** 빌드만 검사 | **yml 4개** 타입, 린트 검사 | **yml 4개** 빌드 검사, AI 리뷰 | **yml 없음** 자동 검사, 배포 없음 |

**히스토리**

| 레포 | 이전 PR | 같은 작업 | 다음 PR |
| --- | --- | --- | --- |
| 소비자 웹뷰 | #1103 앱 송신 데이터 추가 | **#1104 본인인증 결과화면** | #1105 웹뷰 차단 모달 |
| 소비자 앱 | #496 중복 스키마 제거 | **#497 본인인증 결과화면** | #498 모달 임시 구현 |

- **같은 작업인데 PR은 둘** 레포마다 다른 기록 사이에 섞임

@@ solution
slide: 24
headline: 앱은 따로 배포하고 관리는 한 레포에서
lead: 관리할 곳을 하나로 줄이기 위해, 동료와 함께 제안하고 만든 구조입니다.

(화면: Workflows 목록 — Admin / Deploy, AI Code Review, CEO / Deploy, ESLint Convention Review, Landing / Deploy, Mobile Dev Merge Actions, Mobile Main Merge Actions, PR Check, Security Risk Assessment, Slack PR Opened Notification, Web Apps Changelog, Webview / Deploy)

- **환경변수 — 같은 값은 이름 하나로 통일**
  - `VITE_REACT_APP_API_DEV_URL` → `VITE_API_URL_DEV`
  - 웹뷰와 관리자 배포가 같은 시크릿을 사용

```yaml
# deploy-webview.yml
VITE_API_URL_DEV: ${{ secrets.VITE_API_URL_DEV }}

# deploy-admin.yml
VITE_API_URL_DEV: ${{ secrets.VITE_API_URL_DEV }}
```

- **워크플로우 — 바뀐 앱만 골라 검사하고 배포**
  - `apps/admin/**` → `deploy-admin`
  - 안 바뀐 웹뷰와 랜딩은 검사를 건너뜀

(화면: 체크 결과 — Check / admin ✓, Check / webview 건너뜀, Check / landing 건너뜀, Check / mobile ✓)

- **히스토리 — 머지하면 변경 기록까지 자동으로**
  - PR 제목과 라벨 → `apps/admin/CHANGELOG.md`
  - 앱은 release-history.json에 OTA 이력

(화면: Web Apps Changelog, on: pull_request — update-changelog ✓)

@@ result
slide: 25
headline: PR 하나에 앱과 관리자, 기록은 5분 안에 자동으로
lead: 채팅 이미지를 서명 URL로 바꾼 실제 PR입니다. 예전이라면 레포 두 개에서 따로 했을 작업입니다.

1. 14:10:57 **PR #262 머지** — 소비자 앱 13개, 관리자 4개 파일을 함께 수정
2. 14:15:29 **앱 업데이트 이력 저장** — OTA 배포가 끝나면 release-history.json에 기록
3. 14:15:50 **관리자 변경 기록 추가** — 같은 PR 제목으로 CHANGELOG.md에 한 줄

(화면: GitHub PR "[feature] [소비자 앱] 사용자 동근 채팅 presignedURL 도입 #262", Merged, 3 commits into main from hotfix/common/donggeun-presigned-url/mlnls, on Oct 19, Conversation 0 · Commits 3 · Checks 10 · Files changed 17)

```bash
$ git log -2 --date=format-local:%T --format='%h %ad %s'
d5309e62 14:15:50 docs: update web changelog [skip ci]
81272b46 14:15:29 ota: update release history [skip ci]
```

| 항목 | 전 | 후 |
| --- | --- | --- |
| 환경변수 관리 | 레포 4곳 | **1곳** |
| 워크플로우 관리 | 레포 4곳 | **1곳** |
| 변경 기록이 남는 앱 | 1개 | **4개** |

- **47건** 앱 2개 이상 함께 고친 PR — 219건 중
