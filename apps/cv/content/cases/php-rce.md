@@ problem
slide: 42
headline: 취약점은 계속 나오는데 PHP 7.4엔 공식 릴리스가 없음
lead: 큰 보안 이슈가 잦아진 시기에, 맡은 사이트는 공식 지원이 끝난 PHP 7.4였습니다.

| 공개 | 이슈 | 공식 패치 |
| --- | --- | --- |
| 2025.12 | **React2Shell** React 서버 컴포넌트 · 원격 코드 실행 | **나옴** 업데이트로 해결 |
| 2026.10 | **PHP2Shell** PHP · 원격 코드 실행 | **8.2 이상만** 7.4는 소스 패치만 공개 |
| 2026.11 | **phpAfterShell** PHP 세션 · 원격 코드 실행 | **8.2 이상만** 7.4용 릴리스 없음 |

- ✕ **버전 업그레이드** CMS 전체 확인이 필요해 당장은 늦음
- ✕ **공식 패치 대기** 지원이 끝난 버전이라 기다려도 나오지 않음
- ✓ **직접 완화 패치** 맡은 사이트는 내가 먼저 막기로 결정

@@ solution
slide: 43
headline: 기다리지 않고 직접 완화 패치
lead: 소식을 보면 내 프로젝트에 걸리는지부터 확인하고, 막을 수 있는 길부터 막습니다.

| | **PHP2Shell** 2026.10 | **phpAfterShell** 2026.11 |
| --- | --- | --- |
| 걸리는지 확인 | Apache에 PHP를 붙여 쓰는 구성, 가장 위험한 조건에 해당 | 방문자가 입력한 값이 세션에 저장되는 구조라 해당 |
| 직접 한 일 | **7.4용 소스 패치로 PHP를 다시 빌드** 요청 크기 제한, 안 쓰는 기능 끄기 | **세션 저장 방식을 직접 교체** 다 쓴 파일로 한 번에 바꿔치기 |
| 이렇게 한 이유 | 패치 하나에만 기대지 않고 공격이 들어오는 길까지 좁히려고 | 10월에 끈 기능으로 주 경로는 이미 막혔고 남은 길까지 닫으려고 |

PHP2Shell — 직접 한 일:

```bash
bash rebuild-php.sh
session.upload_progress.enabled = 0
post_max_size = 8M
```

- `bash rebuild-php.sh` — 7.4.33 + 보안팀 패치
- `session.upload_progress.enabled = 0` — 공격 경로 차단
- `post_max_size = 8M` — CMS만 32M

phpAfterShell — 직접 한 일:

```php
fopen($tmp, 'x')
rename($tmp, $this->file($id))
session.use_strict_mode = 1
```

- `fopen($tmp, 'x')` — 임시 파일에 먼저 저장
- `rename($tmp, $this->file($id))` — 한 번에 교체
- `session.use_strict_mode = 1` — 모르는 세션 거부

@@ result
slide: 44
headline: 막은 뒤에는 실제로 막히는지 확인
lead: 같은 설정으로 띄워 요청을 보내 보고, 점검 스크립트로도 남겨 두었습니다.

**같은 설정으로 요청을 보내 확인**

| 요청 | 결과 | 응답 |
| --- | --- | --- |
| **안 쓰는 기능** | 꺼진 상태로 적용 | `"upload_progress":"0"` |
| **작은 요청** | 평소처럼 처리 | `"received_post_fields":1` |
| **9MB 요청** | 본문을 받지 않고 차단 | `"received_post_fields":0` |

**security-check.sh** — 서버에서 돌리는 점검 스크립트

- **1부 적용됐는지 · 8가지**
  - ✓ 패치된 PHP로 떠 있는지
  - ✓ 세션 저장 방식이 바뀌었는지
  - ✓ 9MB 요청이 막히는지
- **2부 침해 흔적이 있는지 · 6가지**
  - ✓ 비정상 종료 기록
  - ✓ 최근 바뀐 PHP 파일
  - ✓ 업로드 폴더 안의 스크립트
  - ✓ 낯선 프로세스
