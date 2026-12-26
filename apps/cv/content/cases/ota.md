@@ problem
slide: 26
headline: 급한 수정도 스토어 심사를 기다려야
lead: 이전 버전으로 되돌려도, 새 코드가 필요한 문제는 남습니다.

| 방법 | 새 코드 | 심사 | 남는 문제 |
| --- | --- | --- | --- |
| 스토어 재배포 | ✓ 넣을 수 있음 | ✗ 통과까지 대기 | 심사가 끝날 때까지 버그가 그대로 노출 |
| 이전 버전 복구 | ✗ 넣을 수 없음 | ✓ 필요 없음 | 이전 버전에도 있던 문제는 해결되지 않음 |
| **OTA 업데이트** | ✓ 넣을 수 있음 | ✓ 필요 없음 | 네이티브 변경이 섞이면 앱과 코드가 어긋남 |

@@ solution
slide: 27
headline: PR 하나로 검사부터 배포까지 자동으로
lead: 심사 없이 나가는 만큼, OTA로 보내도 되는지 검사하는 흐름을 함께 만들었습니다.

**PR을 올리면**

1. 브랜치 확인 — `hotfix/* → main`
2. 라벨 확인 — `ota`
3. 네이티브 변경 검사 — `app.json · ios · android`
4. 코드 검사 — `typecheck · lint`

**머지하면**

1. 한 번 더 검사 — 섞인 파일 있으면 중단
2. EAS가 배포 — `--channel production`
3. 이력 기록 — `release-history.json`
4. 사용자 앱 — 앱을 켜면 새 코드 적용

**판단 기준**

- ✗ **파일만 보고 판단** JS만 바꿔도 앱 버전이나 설정에 기대는 코드가 있음
- ✗ **라벨만 믿고 배포** 잘못 붙이면 네이티브 변경이 섞여도 그대로 나감
- ✓ **라벨 + 파일 검사** 의도는 사람이 표시하고 실수는 CI가 차단

```text
Validate version bump for non-OTA PR
1  ▶ Run echo "🔍 OTA PR이 아니므로 version 증가 검증 시작"
26 🔍 OTA PR이 아니므로 version 증가 검증 시작
27 ❌ app.json이 변경되지 않았습니다.
28 ❌ OTA PR이 아닌 경우 version 증가가 반드시 필요합니다.
29 Error: Process completed with exit code 1.
```

@@ result
slide: 28
headline: 급한 버그 수정도 머지하고 5분 남짓이면 배포
lead: 직접 올린 앱 수정 9건도 이 흐름으로 심사 없이 내보냈습니다.

`MKD-84` 앱 업데이트 뒤 로그인하면 새로고침되는 오류 — **등록부터 배포까지 1시간 24분**

1. 티켓 등록 16:49:35
2. 수정 커밋 17:59:35
3. PR 머지 18:08:02
4. 티켓 완료 18:08:09 (자동)
5. OTA 배포 18:13:06 (자동)

- **ota 라벨을 달고 머지** (화면: GitHub PR 타임라인 — self-assigned this on Sep 9, added ota · hotfix labels on Sep 9, merged commit 2352088 into main on Sep 9, 7 checks passed)
- **OTA만 골라 배포, 5분 5초** (화면: Status Success · Total duration 5m 5s · Artifacts –, handle-ota 5m 2s ✓, handle-release-merge 건너뜀)

- **9건** 직접 올린 OTA — 모노레포 기준
- **23건** 팀에서 나간 OTA — 모노레포 기준
- **4분 24초** 머지 후 배포 기록까지 — 23건의 중간값
