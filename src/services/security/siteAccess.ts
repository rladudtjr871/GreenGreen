import { SignJWT, jwtVerify } from "jose";
import type { NextResponse } from "next/server";

import {
  SITE_ACCESS_COOKIE_NAME,
  SITE_ACCESS_PIN_LENGTH,
  SITE_ACCESS_SESSION_TTL_SECONDS,
} from "@/constants/siteAccess";

/** 잠금 해제 세션 JWT의 서명 알고리즘이다. 검증 시 이 값만 허용한다. */
const JWT_ALGORITHM = "HS256";
/** 토큰을 발급한 주체(iss)다. */
const JWT_ISSUER = "greengreen";
/** 잠금 해제 세션 전용 대상(aud)으로, API 접근 토큰과 서로 바꿔 쓰지 못하게 구분한다. */
const JWT_AUDIENCE = "greengreen-site";

/** 비밀번호 형식(숫자 정해진 자릿수)이다. */
const PIN_PATTERN = new RegExp(`^\\d{${SITE_ACCESS_PIN_LENGTH}}$`);

const textEncoder = new TextEncoder();

/** 서버 환경변수에서 잠금 해제 비밀번호를 읽고 형식이 맞지 않으면 null을 반환한다. */
function getSitePin(): string | null {
  // 비밀번호는 서버 전용 환경변수에서만 읽어 브라우저 번들에 포함되지 않게 한다.
  const pin = process.env.SITE_ACCESS_PIN?.trim();
  return pin && PIN_PATTERN.test(pin) ? pin : null;
}

/** 서명 비밀키와 현재 비밀번호를 합쳐 세션 서명 키를 만들고 설정이 없으면 null을 반환한다. */
function getSessionKey(): Uint8Array | null {
  const secret = process.env.API_ACCESS_TOKEN_SECRET?.trim();
  const pin = getSitePin();

  if (!secret || !pin) {
    return null;
  }

  // 비밀번호를 서명 키에 섞어 두면 비밀번호를 바꾸는 즉시 기존 세션이 모두 무효가 된다.
  // 세션 목록을 따로 저장하지 않고도 "비밀번호 변경 = 전체 로그아웃"을 보장하기 위함이다.
  return textEncoder.encode(`${secret}\u0000site-access\u0000${pin}`);
}

/** 잠금 해제 기능에 필요한 환경변수가 모두 설정되어 있는지 확인한다. */
export function isSiteAccessConfigured(): boolean {
  return getSessionKey() !== null;
}

/** 입력값이 정해진 자릿수의 숫자 문자열인지 확인한다. */
export function isPinFormat(value: unknown): value is string {
  return typeof value === "string" && PIN_PATTERN.test(value);
}

/** 입력한 비밀번호가 설정된 비밀번호와 같은지 비교한다. */
export function matchesSitePin(input: string): boolean {
  const pin = getSitePin();

  if (!pin || input.length !== pin.length) {
    return false;
  }

  // 첫 글자가 다를 때 바로 끝내지 않고 모든 자리를 비교한다.
  // 응답 시간 차이로 몇 번째 자리까지 맞았는지 추측하지 못하게 하기 위함이다.
  let difference = 0;

  for (let index = 0; index < pin.length; index += 1) {
    difference |= input.charCodeAt(index) ^ pin.charCodeAt(index);
  }

  return difference === 0;
}

/** 잠금 해제 세션 쿠키가 유효한지 확인한다. */
export async function verifySiteSession(token: string | undefined): Promise<boolean> {
  const key = getSessionKey();

  // 설정이 없으면 항상 잠긴 상태로 둔다.
  // 환경변수 누락이 곧 사이트 공개로 이어지지 않도록 실패 시 닫힌 쪽을 택한다.
  if (!key || !token) {
    return false;
  }

  try {
    await jwtVerify(token, key, {
      algorithms: [JWT_ALGORITHM],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
    return true;
  } catch {
    // 서명 불일치, 만료, 비밀번호 변경으로 인한 키 불일치는 모두 잠긴 상태로 처리한다.
    return false;
  }
}

/** 잠금 해제 세션을 발급해 응답 쿠키에 저장하고 설정이 없으면 false를 반환한다. */
export async function setSiteSessionCookie(response: NextResponse): Promise<boolean> {
  const key = getSessionKey();

  if (!key) {
    return false;
  }

  // 1. 만료 시각만 담은 서명 토큰을 만든다.
  // 클라이언트가 값을 바꾸면 서명이 맞지 않아 proxy 검증에서 거절된다.
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: JWT_ALGORITHM, typ: "JWT" })
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SITE_ACCESS_SESSION_TTL_SECONDS}s`)
    .sign(key);

  // 2. 스크립트에서 읽을 수 없는 httpOnly 쿠키로 저장한다.
  // SameSite=Lax로 외부 링크나 홈 화면 앱으로 들어올 때도 잠금 해제 상태가 유지된다.
  response.cookies.set({
    name: SITE_ACCESS_COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SITE_ACCESS_SESSION_TTL_SECONDS,
  });

  return true;
}
