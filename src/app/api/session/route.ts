import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import {
  API_ACCESS_TOKEN_COOKIE_NAME,
  API_INVALID_REQUEST_MESSAGE,
} from "@/constants/apiAccess";
import { ensureAccessTokenCookie } from "@/services/security/accessTokenCookie";
import {
  errorResponse,
  isSameOriginRequest,
} from "@/services/security/apiGuard";

/** 익명 접근 토큰이 없거나 곧 만료되면 새로 발급한다. */
export async function POST(request: NextRequest) {
  // 1. 우리 페이지에서 보낸 요청만 받는다.
  // 다른 사이트가 방문자 브라우저로 토큰을 발급받아 API를 호출하지 못하게 하기 위함이다.
  if (!isSameOriginRequest(request)) {
    return errorResponse(API_INVALID_REQUEST_MESSAGE, 403);
  }

  // 2. 페이지 요청 없이 오래 이어 쓴 홈 화면 웹앱은 proxy가 실행되지 않아 토큰이 만료될 수 있다.
  // 이 경로에서 페이지 요청과 같은 규칙으로 토큰을 확인하고 필요할 때만 재발급한다.
  const response = new NextResponse(null, {
    status: 204,
    headers: { "Cache-Control": "no-store" },
  });
  const result = await ensureAccessTokenCookie(
    request.cookies.get(API_ACCESS_TOKEN_COOKIE_NAME)?.value,
    response,
  );

  // 3. 비밀키가 없으면 발급할 수 없으므로 상세 원인 없이 서버 오류만 알린다.
  if (result === "unavailable") {
    return errorResponse("잠시 후 다시 시도해 주세요.", 500);
  }

  return response;
}
