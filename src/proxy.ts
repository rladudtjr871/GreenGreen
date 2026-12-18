import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import {
  API_ACCESS_TOKEN_COOKIE_NAME,
  API_TOKEN_EXPIRED_MESSAGE,
} from "@/constants/apiAccess";
import {
  SITE_ACCESS_COOKIE_NAME,
  SITE_UNLOCK_API_PATH,
  SITE_UNLOCK_PAGE_PATH,
} from "@/constants/siteAccess";
import { ensureAccessTokenCookie } from "@/services/security/accessTokenCookie";
import {
  createForeignApiResponse,
  isForeignRequest,
} from "@/services/security/countryAccess";
import { verifySiteSession } from "@/services/security/siteAccess";

/** 해외 IP와 잠긴 상태의 요청을 걸러내고, 잠금 해제된 페이지 요청에는 익명 접근 토큰을 확인해 필요하면 새로 발급한다. */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. 잠금 해제 세션 쿠키를 먼저 확인한다.
  // 사업자 신고 전까지 운영자만 쓰도록, 비밀번호를 통과하지 않은 요청은 페이지와 데이터 모두 막는다.
  const isUnlocked = await verifySiteSession(
    request.cookies.get(SITE_ACCESS_COOKIE_NAME)?.value,
  );

  if (pathname.startsWith("/api/")) {
    // 2. API 요청은 국가를 먼저 검사한다.
    // 해외 요청은 Route Handler까지 가지 않고 여기서 빈 데이터로 응답한다.
    // T-Data 호출 한도, 문의 메일 발송, 비밀번호 시도를 해외에서 소모하지 못하게 하기 위함이다.
    if (isForeignRequest(request)) {
      return createForeignApiResponse(request);
    }

    // 3. 비밀번호 확인 API만 잠긴 상태에서도 통과시킨다.
    // 그 밖의 API는 잠금 해제 전에는 401로 거절해 주소만 알고 데이터를 가져가지 못하게 한다.
    if (pathname !== SITE_UNLOCK_API_PATH && !isUnlocked) {
      return NextResponse.json(
        { message: API_TOKEN_EXPIRED_MESSAGE },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }

    return NextResponse.next();
  }

  // 4. 잠금 화면 주소로 직접 들어온 경우, 이미 잠금 해제됐으면 지도로 보낸다.
  if (pathname === SITE_UNLOCK_PAGE_PATH) {
    return isUnlocked
      ? NextResponse.redirect(new URL("/", request.url))
      : NextResponse.next();
  }

  // 5. 잠긴 상태의 페이지 요청은 주소를 유지한 채 잠금 화면을 보여준다.
  // 비밀번호를 통과한 뒤 새로고침만 하면 원래 보려던 페이지가 열리게 하기 위함이다.
  // 잠금 화면이 원래 주소의 응답으로 캐시되지 않도록 no-store를 붙인다.
  if (!isUnlocked) {
    const response = NextResponse.rewrite(new URL(SITE_UNLOCK_PAGE_PATH, request.url));
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }

  const response = NextResponse.next();

  // 6. 페이지 요청 시점에 토큰을 미리 준비해 첫 API 호출부터 토큰이 실리게 한다.
  // 홈 화면 웹앱처럼 페이지 요청 없이 오래 이어 쓰는 경우는 /api/session 재발급이 보완한다.
  await ensureAccessTokenCookie(
    request.cookies.get(API_ACCESS_TOKEN_COOKIE_NAME)?.value,
    response,
  );

  return response;
}

export const config = {
  // 정적 파일, 이미지 최적화, 확장자가 있는 파일 요청에는 실행하지 않는다.
  // API 요청은 해외 IP 처리와 잠금 확인을 위해 포함한다.
  matcher: [
    "/((?!_next/static|_next/image|.*\\.[a-zA-Z0-9]+$).*)",
  ],
};
