@@ intro
slide: 48
headline: 테이블과 권한까지 직접 다뤄 본 Supabase
lead: AWS SAA 문제 풀이 앱을 만들면서, PostgreSQL로 테이블과 권한을 직접 짜 봤습니다.

**PC와 휴대폰에서 푸는 모의고사** 예시 계정

(화면: PC — AWS SAA-C03, 실전 모의고사 12 · 65 문제 · 제한 시간 130분 · 최근 점수 53 / 65 · 정답률 82%, 탭 문제 풀이 / 워크북 / 플래시카드 / 오답노트, 응시 기록 2회 — 2회차 53 / 65 · 82%, 1회차 40 / 65 · 62%)

(화면: 휴대폰 — 실전 모의고사 12 풀이 중, 실전 타이머 02:09:59, 1 / 65 답변, Question #1 VPC 아키텍처 문제와 보기 A · B)

**Supabase와 PostgreSQL로 직접 해 본 것**

- **테이블** 사용자, 풀이, 응시 기록 등 6개 설계
- **접근 권한** 테이블은 잠그고 DB 함수로만 읽고 쓰기
- **관리자 권한** 관리자만 모두의 풀이 기록 조회

```text
alter table saa_users
  enable row level security;
revoke all on saa_users from anon;
```

- **S3 + CloudFront 배포**
- **PWA로 앱처럼 설치**
