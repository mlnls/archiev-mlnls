@@ problem
slide: 10
headline: SSR을 켜 두고도 빈 화면부터 보내던 메인
lead: 법조인 검색 사이트 법조인대관은 빈 HTML을 보내고, JS가 모두 실행된 뒤에야 화면이 채워졌습니다.

(화면: Lighthouse Performance 72, First Contentful Paint 1.8 s, Largest Contentful Paint 2.3 s, Total Blocking Time 0 ms, Cumulative Layout Shift 0, Speed Index 4.7 s)

1. **페이지 요청**
2. **서버 렌더링** — <Client>가 전체를 감싸 null 반환 (**원인**)
3. **빈 HTML 도착** — 첫 표시까지 1.8초
4. **JS 다운로드 · 실행** — 끝나야 내용을 그리기 시작
5. **화면 완성** — 다 채워지기까지 4.7초

@@ solution
slide: 11
headline: 원인을 하나 걷어낼 때마다 다시 측정
lead: 첫 원인을 고치자 글자는 빨리 떴지만 LCP가 남아, 다시 재서 폰트가 원인인 것을 찾았습니다.

1. **서버가 내용까지 그리게** — 72점 → **86점**
   - **원인** 페이지 전체를 <Client>로 감싸 서버가 빈 화면을 보냄
   - **해결** 감싼 코드를 걷어내고, window 대신 useRouter로 주소 확인

```diff
- <Client>
-   {getLayout(<Component {...props} />)}
- </Client>
+ {getLayout(<Component {...props} />)}
```

2. **폰트가 글자를 막지 않게** — 86점 → **99점**
   - **원인** 외부 서버에서 받는 폰트 1.6MB, 다 받을 때까지 글자가 늦음
   - **해결** 먼저 받고(preload), 기다리는 동안 기본 글꼴로 표시, 1년 캐시

```diff
+ <link rel="preload" as="font" ... />
+ font-display: swap;
+ url('/fonts/Pretendard-Bold.woff2')
+ Cache-Control: max-age=31536000
```

@@ result
slide: 12
headline: 첫 화면 성능 72점에서 99점으로
lead: 첫 내용은 1.8초에서 0.4초, 가장 큰 요소는 2.3초에서 0.6초로 빨라졌습니다.

| 측정 항목 | 이전 | SSR 정상화 | 폰트 정리 |
| --- | --- | --- | --- |
| 성능 점수 (Lighthouse) | 72 | 86 | **99** |
| 첫 내용 표시 (FCP) | 1.8초 | 0.4초 | **0.4초** |
| 가장 큰 요소 (LCP) | 2.3초 | 2.6초 | **0.6초** |
| 화면이 채워지는 속도 (Speed Index) | 4.7초 | 0.9초 | **1.0초** |

- 운영 사이트의 첫 HTML에도 본문이 들어 있음

(화면: Lighthouse Performance 99, First Contentful Paint 0.4 s, Largest Contentful Paint 0.6 s, Total Blocking Time 0 ms, Cumulative Layout Shift 0, Speed Index 1.0 s)
