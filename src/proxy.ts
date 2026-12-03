import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { API_ACCESS_TOKEN_COOKIE_NAME } from "@/constants/apiAccess";
import { ensureAccessTokenCookie } from "@/services/security/accessTokenCookie";
import {
  createCountryBlockedResponse,
  isBlockedCountry,
} from "@/services/security/countryAccess";

/** 해외 IP 요청을 차단하고, 페이지 요청마다 익명 접근 토큰을 확인해 필요하면 새로 발급한다. */
export async function proxy(request: NextRequest) {
  // 1. 허용되지 않은 국가의 요청은 페이지와 API 모두 가장 먼저 차단한다.
  // 해외에서 T-Data 호출 한도나 문의 메일 발송을 소모하지 못하게 하기 위함이다.
  if (isBlockedCountry(request)) {
    return createCountryBlockedResponse(request);
  }

  // 2. API 요청은 국가 검사만 하고 그대로 통과시킨다.
  // 토큰 발급은 페이지 요청에서만 하고, API는 각 Route Handler가 토큰을 검사한다.
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  const response = NextResponse.next();

  // 3. 페이지 요청 시점에 토큰을 미리 준비해 첫 API 호출부터 토큰이 실리게 한다.
  // 홈 화면 웹앱처럼 페이지 요청 없이 오래 이어 쓰는 경우는 /api/session 재발급이 보완한다.
  await ensureAccessTokenCookie(
    request.cookies.get(API_ACCESS_TOKEN_COOKIE_NAME)?.value,
    response,
  );

  return response;
}

export const config = {
  // 정적 파일, 이미지 최적화, 확장자가 있는 파일 요청에는 실행하지 않는다.
  // API 요청은 국가 차단을 위해 포함한다.
  matcher: [
    "/((?!_next/static|_next/image|.*\\.[a-zA-Z0-9]+$).*)",
  ],
};
