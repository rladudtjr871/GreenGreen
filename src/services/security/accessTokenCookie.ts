import type { NextResponse } from "next/server";

import {
  API_ACCESS_TOKEN_COOKIE_NAME,
  API_ACCESS_TOKEN_REFRESH_THRESHOLD_SECONDS,
  API_ACCESS_TOKEN_TTL_SECONDS,
} from "@/constants/apiAccess";
import {
  createAccessToken,
  verifyAccessToken,
} from "@/services/security/accessToken";

/** 접근 토큰 확인 결과다. valid는 기존 토큰 유지, issued는 새 토큰 발급, unavailable은 비밀키 미설정이다. */
export type AccessTokenCookieResult = "valid" | "issued" | "unavailable";

/** 현재 쿠키의 접근 토큰이 없거나 곧 만료되면 새 토큰을 발급해 응답 쿠키에 저장한다. */
export async function ensureAccessTokenCookie(
  currentTokenValue: string | undefined,
  response: NextResponse,
): Promise<AccessTokenCookieResult> {
  // 1. 유효 시간이 충분히 남은 토큰은 그대로 사용한다.
  // 요청마다 새 토큰을 만들면 토큰별 호출 횟수 제한이 초기화되기 때문이다.
  const currentToken = await verifyAccessToken(currentTokenValue);
  const nowSeconds = Math.floor(Date.now() / 1_000);

  if (
    currentToken &&
    currentToken.expiresAt - nowSeconds > API_ACCESS_TOKEN_REFRESH_THRESHOLD_SECONDS
  ) {
    return "valid";
  }

  // 2. 토큰이 없거나 곧 만료되면 새로 발급한다.
  // 비밀키가 설정되지 않았으면 발급하지 않고, API가 401로 거절하도록 둔다.
  const nextToken = await createAccessToken();

  if (!nextToken) {
    console.error("API_ACCESS_TOKEN_SECRET is not configured.");
    return "unavailable";
  }

  // 3. 스크립트에서 읽을 수 없는 httpOnly 쿠키로 저장한다.
  // SameSite=Lax는 외부 링크로 들어오는 페이지 이동에는 쿠키를 보내 기존 토큰을 유지하고,
  // 다른 사이트가 보내는 fetch·이미지 등 하위 요청에는 쿠키를 보내지 않는다.
  response.cookies.set({
    name: API_ACCESS_TOKEN_COOKIE_NAME,
    value: nextToken,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: API_ACCESS_TOKEN_TTL_SECONDS,
  });

  return "issued";
}
