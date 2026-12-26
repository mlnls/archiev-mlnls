@@ problem
slide: 13
headline: 해외 IP 차단에 정상 사용자까지 막힘
lead: Next.js 서버가 대신 API를 호출하다 보니, 백엔드에는 모든 요청이 한 IP로 보였습니다.

1. **사용자 A · 사용자 B · 사용자 C** — 각자 다른 IP
2. **Next.js 서버** — SSR · 대신 API 호출
3. **백엔드** (화살표: IP = Next 서버) — 접속 기록에 남은 IP
   - 사용자 A: Next 서버 IP
   - 사용자 B: Next 서버 IP
   - 사용자 C: Next 서버 IP
   - **해외 IP 차단에 모두 함께 걸림**

@@ solution
slide: 14
headline: 서버에서 API를 부를 때 사용자 IP를 그대로 전달
lead: 모든 API 호출이 지나가는 공통 HTTP 모듈 한 곳에서 사용자 IP를 이어 붙였습니다.

1. **사용자** 203.0.113.7
2. **로드밸런서** XFF 헤더 추가 (화살표: XFF)
3. **Next.js 서버** — **httpBase.ts · 공통 HTTP** 모든 API 호출이 여기를 지남
   - ① **요청 헤더에서 읽기** next/headers의 x-forwarded-for
   - ② **백엔드 호출에 붙이기** X-Forwarded-For 그대로 전달
   - ③ **호출마다 조정** customForwardedFor · skipForwardedFor
4. **백엔드** (화살표: XFF)

```ts lib/api/http/httpBase.ts
export const httpBase = async <T>(url: string, options: ApiRequestInit = {}) => {
  const { xForwardedFor: customForwardedFor, skipForwardedFor, ...fetchOptions } = options;
  let forwardedIps = customForwardedFor;

  if (typeof window === "undefined" && !skipForwardedFor) {
    const { headers } = await import("next/headers");
    const serverHeaders = await headers();
    forwardedIps = forwardedIps || serverHeaders.get("x-forwarded-for") || undefined;
  }

  res = await fetch(requestUrl, {
    ...fetchOptions,
    headers: {
      "Content-Type": "application/json",
      ...(forwardedIps ? { "X-Forwarded-For": forwardedIps } : {}),
    },
  });
```

- ① `forwardedIps = forwardedIps || serverHeaders.get("x-forwarded-for") || undefined;`
- ② `...(forwardedIps ? { "X-Forwarded-For": forwardedIps } : {}),`
- ③ `const { xForwardedFor: customForwardedFor, skipForwardedFor, ...fetchOptions } = options;`

@@ result
slide: 15
headline: 백엔드 로그에 실제 사용자 IP
lead: 로드밸런서를 거친 요청을 재현해 보니, 백엔드 로그에 실제 사용자 IP가 함께 찍힙니다.

```bash 백엔드가 받은 IP 확인
# 사용자(203.0.113.7)가 로드밸런서를 거쳐 공지사항을 열면
$ curl -s -o /dev/null \
    -H "X-Forwarded-For: 203.0.113.7" \
    localhost:3100/allyeodeulim/notice

# 백엔드 API 서버 접근 로그
$ tail -n 3 access.log
GET /announcement 접속IP=127.0.0.1 X-Forwarded-For=203.0.113.7
```

- **접속IP = 127.0.0.1** 직접 접속한 Next 서버 IP
- **X-Forwarded-For = 203.0.113.7** 로그에 함께 남은 사용자 IP
