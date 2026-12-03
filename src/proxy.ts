import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { API_ACCESS_TOKEN_COOKIE_NAME } from "@/constants/apiAccess";
import { ensureAccessTokenCookie } from "@/services/security/accessTokenCookie";
import {
  createForeignApiResponse,
  isForeignRequest,
} from "@/services/security/countryAccess";

/** 해외 IP의 API 요청은 빈 데이터로 응답하고, 페이지 요청마다 익명 접근 토큰을 확인해 필요하면 새로 발급한다. */
export async function proxy(request: NextRequest) {
  // 1. API 요청은 국가만 검사하고 토큰 발급 없이 통과시킨다.
  // 토큰 발급은 페이지 요청에서만 하고, API는 각 Route Handler가 토큰을 검사한다.
  if (request.nextUrl.pathname.startsWith("/api/")) {
    // 해외 요청은 Route Handler까지 가지 않고 여기서 빈 데이터로 응답한다.
    // T-Data 호출 한도나 문의 메일 발송을 해외에서 소모하지 못하게 하기 위함이다.
    // 페이지는 막지 않아 해외 IP를 쓰는 검색 엔진 크롤러도 페이지를 수집할 수 있다.
    if (isForeignRequest(request)) {
      return createForeignApiResponse(request);
    }

    return NextResponse.next();
  }

  const response = NextResponse.next();

  // 2. 페이지 요청 시점에 토큰을 미리 준비해 첫 API 호출부터 토큰이 실리게 한다.
  // 홈 화면 웹앱처럼 페이지 요청 없이 오래 이어 쓰는 경우는 /api/session 재발급이 보완한다.
  await ensureAccessTokenCookie(
    request.cookies.get(API_ACCESS_TOKEN_COOKIE_NAME)?.value,
    response,
  );

  return response;
}

export const config = {
  // 정적 파일, 이미지 최적화, 확장자가 있는 파일 요청에는 실행하지 않는다.
  // API 요청은 해외 IP 처리를 위해 포함한다.
  matcher: [
    "/((?!_next/static|_next/image|.*\\.[a-zA-Z0-9]+$).*)",
  ],
};
