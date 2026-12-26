@@ problem
slide: 04
headline: 신청이 몰리는 시간, 메인까지 매번 새로 요청
lead: 청년 상담을 신청하는 제주이어드림은, 메인 화면을 열 때마다 백엔드를 새로 불렀습니다.

**시간대별 API 요청 수** (2025년 10월 22일 · 리뉴얼 전)

- 13시: **12,475**
- 14시: 5,124
- 15시: 2,545
- 16시: 4,328

- **220명** 실제 방문자
- **약 13,200건** 페이지 접속
- **약 60번** 한 사람이 연 화면

| 화면 | 내용이 바뀌는 때 | 매번 새로 요청 |
| --- | --- | --- |
| 메인 | 가끔 | 필요 없음 |
| 상담 소개 | 거의 안 바뀜 | 필요 없음 |
| 상담 신청 | 신청할 때마다 | 꼭 필요 |

@@ solution
slide: 05
headline: 바뀌는 속도에 맞춰 페이지마다 다른 캐시
lead: 신청 화면은 늘 최신으로 두고, 사람이 몰리는 메인은 캐시로 응답하게 했습니다.

| 화면과 데이터 | 갱신 방식 |
| --- | --- |
| **메인** 공지 · 배너 · 뉴스 · 정책 | **5분마다 갱신** (1) 그 사이에는 캐시로 응답 |
| **메인 팝업** 관리자가 등록하는 안내 | **바뀔 때만 갱신** (2) 웹훅으로 캐시를 비움 |
| **상담 소개** 대상 · 시간 · 장소 안내 | **API 호출 없음** 내용을 화면에 담아 둠 |
| **상담 신청** 날짜별 예약 가능 여부 | **캐시하지 않음** 열 때마다 최신 값 확인 |

```ts lib/api/services/main/home.ts
const REVALIDATE_5_MIN = 300;

// 메인 공지 · 배너 · 뉴스 · 정책 → 5분마다 새로
export const getMainAnnouncement = async () => {
  const response = await publicHttp.get(ENDPOINTS.MAIN.announcemnet(), {
    cache: "force-cache",
    next: { revalidate: REVALIDATE_5_MIN },
  });
  return { data: response.data };
};

// 팝업 → 관리자가 바꿀 때만 (웹훅)
export const getMainPopup = async () => {
  const response = await publicHttp.cachedGet(ENDPOINTS.MAIN.popupList(), {
    cache: "force-cache",
    next: { tags: ["popup-list"] },
  });
  return { data: response.data };
};

// app/webhooks/route.ts
revalidateTag("popup-list");
```

- (1) `next: { revalidate: REVALIDATE_5_MIN },`
- (2) `next: { tags: ["popup-list"] },` · `revalidateTag("popup-list");`

@@ result
slide: 06
headline: 같은 사람이 100번 열어도 백엔드 호출은 API마다 1번
lead: 신청하러 온 사람은 같은 화면을 여러 번 여니, 반복 방문은 캐시가 대신 응답합니다.

**메인을 100번 열었을 때 백엔드 호출 수**

- 캐시가 없다면: 500번
- 지금 (1): **5번** API 5개가 1번씩

- **팝업은 모두가 함께** 서로 다른 방문자 100명이 열어도 호출은 1번
- **바뀌면 바로 반영** (2) 관리자가 팝업을 바꾸면 그 캐시만 비우고 새로 받음

```bash 백엔드가 받은 요청 수 확인
$ # 메인 페이지에 100번 요청
$ for i in $(seq 100); do curl -s -o /dev/null -w "%{http_code}\n" localhost:3100/; done | sort | uniq -c
    100 200

$ # 그동안 백엔드 API가 실제로 받은 요청 수
  /home/announcement       1번
  /home/banner             1번
  /home/youth-news         1번
  /home/youth-policy       1번
  /user/popup/list         1번

$ # 관리자가 팝업을 바꾸면 → 웹훅으로 그 태그만 비움
$ curl -s -X POST localhost:3100/webhooks -H "x-webhook-secret: ****"
{"success":true,"revalidated":true}

$ # 다시 10번 요청한 뒤
  /home/announcement       1번
  /home/banner             1번
  /home/youth-news         1번
  /home/youth-policy       1번
  /user/popup/list         2번
```
