@@ problem
slide: 07
headline: 검색엔진도 AI도 읽을 내용이 없던 홈페이지
lead: 로백스 홈페이지는 사람에게는 잘 보여도, 검색엔진과 AI에게는 빈 HTML이었습니다.

```html 이전 홈페이지의 첫 HTML (React SPA)
<html lang="ko">
  <head>
    <title>법무법인 로백스</title>
    ...
  </head>
  <body>
    <noscript>You need to enable JavaScript
        to run this app.</noscript>
    <div id="root"></div>
  </body>
</html>
```

- `<div id="root"></div>` → **본문 0자**

| 읽으려던 정보 | 이전 상태 |
| --- | --- |
| (SEO) 페이지 전체 주소 | 사이트맵 없음 |
| (SEO) 페이지별 제목 · 설명 | 모든 페이지가 동일 |
| (SEO) 업무분야 상세 링크 | 눌러야만 주소가 나옴 |
| (SEO) 이미지 설명 | 67장 중 40장 누락 |
| (GEO) 본문 | JS 실행 전에는 비어 있음 |
| (GEO) 법인 · 변호사 관계 | 구조화 데이터 없음 |

@@ solution
slide: 08
headline: Next.js로 옮기고 SEO와 GEO를 차례로
lead: 본문이 비어 있으면 SEO도 GEO도 소용이 없어, 첫 HTML을 완성하는 일부터 시작했습니다.

1. **읽히게** (Next.js로 전환)
   - **서버에서 본문까지 완성** JS를 실행하지 않는 봇도 읽음
   - **페이지 성격별 렌더링** 메인 ISR · 상담 SSG · 소식 SSR
   - **이미지 WebP · 지연 로딩** 기기 크기에 맞춰 변환
2. **찾아지게** (SEO)
   - **사이트맵을 1시간마다 갱신** 목록 뒤쪽의 오래된 글까지 안내
   - **페이지별 제목 · 설명** 공식 주소 지정, 404는 색인 제외
   - **카드를 실제 링크로** 봇이 상세 주소를 따라갈 수 있음
3. **이해되게** (GEO)
   - **JSON-LD로 관계 표시** 법인 · 변호사 · 기사 · 업무분야
   - **대표 제목을 내용 그대로** 업무분야 · 구성원 · 법인소식
   - **이미지마다 설명** 변호사 이름과 직함, 기사 제목

**직접 찾아 보완한 것**

- **메뉴 링크** 첫 HTML에 빠져 있어 포함되도록 수정
- **새 글 반영** 관리자가 저장하면 캐시를 바로 갱신
- **운영 비용** k6로 재보고 고정 요금 서버로 이전
- **검색 유입** Search Console 지표를 관리자 화면에 추가

@@ result
slide: 09
headline: JS 없이도 본문과 구조화 데이터가 그대로 읽히는 HTML
lead: 운영 중인 lawvax.co.kr을 JS 없이 받아 확인한 값입니다.

| 확인한 것 | 이전 | 지금 |
| --- | --- | --- |
| 첫 HTML 본문 | 0자 | **메인 약 7,000자** |
| 사이트맵 | 없음 | **주소 377개** |
| 제목 · 설명 | 모든 페이지 동일 | **페이지마다 다름** |
| 구조화 데이터 | 없음 | **법인 · 변호사 · 기사 · 업무** |
| 이미지 설명 | 67장 중 40장 누락 | **누락 0장 (주요 7개 페이지)** |
| 없는 주소 | 메인으로 이동 | **404로 응답** |
| 메인 용량 | 14.1MB | **0.73MB (영상 넣기 전, 로컬)** |

(화면: Lighthouse https://lawvax.co.kr/ SEO 100)

```bash JS 없이 받아 보기
$ curl -s https://lawvax.co.kr/sitemap.xml
  | grep -o "<loc>" | wc -l
377

$ curl -s -o /dev/null -w "%{http_code}"
  https://lawvax.co.kr/no-such-page
404
```
