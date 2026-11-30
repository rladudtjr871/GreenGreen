import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { API_ACCESS_TOKEN_COOKIE_NAME } from "@/constants/apiAccess";
import { ensureAccessTokenCookie } from "@/services/security/accessTokenCookie";

/** 페이지 요청마다 익명 접근 토큰을 확인하고 없거나 곧 만료되면 새로 발급한다. */
export async function proxy(request: NextRequest) {
  const response = NextResponse.next();

  // 페이지 요청 시점에 토큰을 미리 준비해 첫 API 호출부터 토큰이 실리게 한다.
  // 홈 화면 웹앱처럼 페이지 요청 없이 오래 이어 쓰는 경우는 /api/session 재발급이 보완한다.
  await ensureAccessTokenCookie(
    request.cookies.get(API_ACCESS_TOKEN_COOKIE_NAME)?.value,
    response,
  );

  return response;
}

export const config = {
  // API, 정적 파일, 이미지 최적화, 확장자가 있는 파일 요청에는 토큰을 발급하지 않는다.
  matcher: [
    "/((?!api|_next/static|_next/image|.*\\.[a-zA-Z0-9]+$).*)",
  ],
};
