@@ problem
slide: 20
headline: 같은 전화번호인데 프로젝트마다 다른 결과
lead: 프로젝트가 생길 때마다 같은 함수를 새로 만들어, 동작도 규칙도 조금씩 달라졌습니다.

```ts
formatPhoneNumber('0212345678')
```

서울 번호 입력

| 프로젝트 | 파일 | 결과 | 출력 |
| --- | --- | --- | --- |
| 마켓:D 관리자 | lib/utils/format.ts | ✓ | 02-1234-5678 |
| 마켓:D 웹뷰 | lib/utils/common.ts | ✗ | 0212345678 |
| 마켓:D 앱 | lib/utils/auth.ts | ✗ | 021-2345-678 |
| 법조인대관 | lib/util.ts | ✗ | 021-234-5678 |
| 로백스 | utils/admin.ts | ✗ | 021-2345-678 |

- **함수** 같은 기능을 프로젝트마다 다시 작성
- **컨벤션** 폴더 구조도 API 호출도 제각각
- **초기 세팅** 프로젝트마다 처음부터 다시 설정

@@ solution
slide: 21
headline: 공통 모듈은 함께 만들고 규칙은 bc CLI에 담아서
lead: 팀이 함께 정한 규칙을, 문서 대신 명령어로 실행하게 했습니다.

```bash
$ bc init
? 무엇을 생성할까요?
  단일 프로젝트  (React 또는 Next 하나)
❯ 모노레포  (pnpm + Turborepo, 앱 하나로 시작)
? 모노레포(루트 폴더) 이름: my-project
? 처음 만들 앱 이름 (apps/ 아래에 생성): portal
? 이 앱의 프레임워크는? Next.js
  모노레포 'my-project' 생성 중...
  pnpm install 중...
✓ 모노레포 'my-project' 가 생성되었습니다!
  앱을 더 추가하려면 루트에서:  bc add
$
```

| 명령 | 하는 일 |
| --- | --- |
| `bc init` | 새 프로젝트 생성 |
| `bc add` | 모노레포에 앱 추가 |
| `bc adopt` | 기존 프로젝트에 적용 |

- **공통 모듈 제작에 참여** 유틸 함수 · hooks를 만들고, 코드 리뷰로 컨벤션에 기여, bc CLI가 참조하도록 연결

**useDebounce**

```bash
> npm i @byuckchon-frontend/hooks
```

- **AI도 같은 규칙으로** AI에게 코드를 맡겨도 사내 패키지와 컨벤션부터 확인하고 시작

```markdown AGENTS.md
## 사내 패키지를 먼저 쓴다

직접 구현하기 전에 이미 있는지
반드시 먼저 확인하세요.
```

@@ result
slide: 22
headline: 명령 한 번이면 모두 같은 구조로 시작
lead: 여러 프로젝트를 동시에 맡아도, 한 사람이 짠 것처럼 이어집니다.

bc init 결과

```text
my-project
├ .github/workflows
├ apps/portal
├ packages/config-eslint
├ packages/config-typescript
├ tools/review.config.mjs
├ AGENTS.md
├ eslint.config.mjs
├ prettier.config.mjs
├ pnpm-workspace.yaml
└ turbo.json
```

**다시 확인** 함께 만든 공통 모듈로 모두 같은 결과

1. `FormatData().formatPhoneNumber('0212345678')`
2. 02-1234-5678

- **38초** 새 모노레포 하나 만드는 시간 — Next.js 앱과 패키지 설치까지 실측
- **7개** 같은 AGENTS.md로 시작한 프로젝트 — 직접 세팅한 프로젝트 기준
- **15개** 공통 모듈을 쓰는 레포 — 코드에서 실제로 불러오는 곳만
- **22개** 홈페이지 사용법 문서 — hooks · core · utils
