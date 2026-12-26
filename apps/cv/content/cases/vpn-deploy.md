@@ problem
slide: 30
headline: 사람이 서버에 들어가 배포하고 버전 이력도 두 곳에 따로
lead: 법조인대관을 테섭과 본섭에 직접 배포했고, 도커와 깃허브에 이력이 나뉘어 롤백할 때 싱크가 맞지 않았습니다.

**배포** 서버까지 직접 접속

1. **내 맥** VPN 켜기
2. **VPN** 허용된 IP로 변경
3. **베스천** pem 키로 접속
4. **서버** SSH 접속

```text
docker pull → stop → run
```

매번 직접 입력

| | |
| --- | --- |
| 테섭 먼저 | 확인한 뒤 본섭에 한 번 더 배포 |
| 본섭 핫픽스 | 사람이 서버에서 바로 적용하고 관리 |

**이력** 도커와 깃허브 이중 관리

- **Docker Hub** 버전으로 기록

```text
REPOSITORY                     TAG
lawtimes/lawtimes-lawman-front v1.8.11
```

- **GitHub** 커밋으로만 기록

```text
a567695  LPP-30 Fix ticket history pagination
d93877e  Add lawman profile share button
```

- ✕ 어느 커밋이 어느 버전인지 서로 싱크가 어긋남

@@ solution
slide: 31
headline: VPN 안 베스천에 러너를 두고 머지하면 바로 배포
lead: VPN 설정은 그대로 두고, 베스천 안의 러너가 GitHub에서 배포 작업을 가져옵니다.

**GitHub**

- **PR 머지** dev · main
- **GitHub Actions** 버전 계산 · 이미지 빌드

**사내 VPN 안** (외부 접속은 VPN IP만 허용)

- **베스천 서버** self-hosted 러너 — main · dev 작업만 받음
- **본섭** main 머지 — :3000 · :3001
- **테섭** dev · main 머지 — :3001

1. ① 워크플로 실행: PR 머지 → GitHub Actions
2. ② 이미지 push: GitHub Actions → Docker Hub (v1.8.45 · v1.8.45-test)
3. ③ 작업 가져감: 베스천 서버 → GitHub Actions (나가는 연결만 사용)
4. ④ SSH: 베스천 서버 → 본섭, 테섭
5. ⑤ 새 이미지 pull: Docker Hub → 본섭, 테섭

@@ process
slide: 32
headline: 브랜치로 배포할 곳을 정하고 PR 라벨로 버전을 통일
lead: 머지 한 번에 GitHub 태그와 Docker 이미지에 같은 버전이 함께 기록됩니다.

1. **dev** 에 머지 → 배포 → **테섭** 머지할 때마다 순번 증가 `v1.8.45-test.1`
2. **main** 에 머지 → **본섭** 배포 후 릴리스 노트 작성 `v1.8.45`
3. **main** 에 머지 → **테섭** 본섭과 같은 버전 `v1.8.45-test`
4. main → dev: 자동 머지로 dev도 최신 유지

| PR 라벨 | v1.8.44 다음 버전 |
| --- | --- |
| `release:patch` | `v1.8.45` 기본값 · 자동으로 붙음 |
| `release:minor` | `v1.9.0` 페이지 단위 · 리뉴얼 |
| `release:major` | `v2.0.0` |

| | |
| --- | --- |
| GitHub 태그 | `lawpeople-v1.8.45` |
| Docker 이미지 | `lawman-front:v1.8.45` |

@@ result
slide: 33
headline: 본섭과 테섭을 GitHub 하나에서 관리
lead: 배포도 버전도 롤백도 이제 GitHub 안에서 끝납니다.

| | 이전 | 지금 |
| --- | --- | --- |
| 배포 | VPN부터 서버까지 직접 접속 | **PR 머지 한 번이면 끝** |
| 본섭 · 테섭 | 서버마다 따로 교체 | **main 머지로 같은 버전을 함께 배포** |
| 버전 | 도커는 버전, 깃허브는 커밋 | **깃허브 태그와 도커 이미지가 같은 번호** |
| 배포 실패 | 사람이 서버에서 직접 확인 | **60초 응답 없으면 그 포트만 자동 복구** |
| 롤백 | 팀원끼리 버전 싱크가 어긋남 | **버전만 입력하면 빌드 없이 교체** |
