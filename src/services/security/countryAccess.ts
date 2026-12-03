import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import {
  ALLOWED_COUNTRY_CODES,
  COUNTRY_BLOCKED_MESSAGE,
  VERCEL_IP_COUNTRY_HEADER,
} from "@/constants/countryAccess";

/** 요청 IP의 국가가 허용 목록에 없으면 true를 반환한다. */
export function isBlockedCountry(request: NextRequest): boolean {
  // 1. Vercel이 판별한 국가 코드 헤더를 읽는다.
  // Vercel은 이 헤더를 클라이언트가 보낸 값으로 덮어쓰지 않고 직접 채워 넣으므로 위조할 수 없다.
  const countryCode = request.headers.get(VERCEL_IP_COUNTRY_HEADER)?.trim().toUpperCase();

  // 2. 헤더가 없으면 차단하지 않는다.
  // 로컬 개발 서버처럼 Vercel 밖에서 실행될 때는 헤더가 없으므로, 여기서 막으면 개발이 불가능해진다.
  if (!countryCode) {
    return false;
  }

  // 3. 허용 목록에 없는 국가만 차단한다.
  return !ALLOWED_COUNTRY_CODES.includes(countryCode);
}

/** 차단된 국가의 요청에 API는 JSON, 페이지는 텍스트로 403 응답을 만든다. */
export function createCountryBlockedResponse(request: NextRequest): NextResponse {
  // 1. 차단 응답이 브라우저나 CDN에 캐시되지 않게 한다.
  // 캐시되면 허용 국가 사용자에게 차단 응답이 재사용될 수 있기 때문이다.
  const headers = { "Cache-Control": "no-store" };

  // 2. API 요청은 다른 API 오류와 같은 { message } 형식으로 반환한다.
  // 클라이언트의 공통 오류 처리가 그대로 메시지를 읽을 수 있게 하기 위함이다.
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json(
      { message: COUNTRY_BLOCKED_MESSAGE },
      { status: 403, headers },
    );
  }

  // 3. 페이지 요청은 브라우저에 바로 보이도록 텍스트로 반환한다.
  return new NextResponse(COUNTRY_BLOCKED_MESSAGE, {
    status: 403,
    headers: { ...headers, "Content-Type": "text/plain; charset=utf-8" },
  });
}
