import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { API_INVALID_REQUEST_MESSAGE } from "@/constants/apiAccess";
import {
  SITE_UNLOCK_GLOBAL_MAX_ATTEMPTS,
  SITE_UNLOCK_IP_MAX_ATTEMPTS,
  SITE_UNLOCK_MISMATCH_MESSAGE,
  SITE_UNLOCK_RATE_LIMITED_MESSAGE,
  SITE_UNLOCK_WINDOW_MS,
} from "@/constants/siteAccess";
import {
  errorResponse,
  isSameOriginRequest,
} from "@/services/security/apiGuard";
import { consumeRateLimit } from "@/services/security/rateLimit";
import {
  isPinFormat,
  isSiteAccessConfigured,
  matchesSitePin,
  setSiteSessionCookie,
} from "@/services/security/siteAccess";

/** 요청 본문으로 받는 최대 크기(byte)다. 4자리 비밀번호 JSON보다 충분히 크고 남용은 막는 값이다. */
const MAX_BODY_BYTES = 256;

/** 값이 배열이 아닌 일반 객체인지 확인한다. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** 호출 횟수 제한에 쓸 요청 IP를 읽는다. */
function getClientIp(request: NextRequest): string {
  // Vercel은 x-forwarded-for의 첫 값을 실제 접속 IP로 채워 넣는다.
  // IP는 메모리의 횟수 기록 키로만 쓰고 로그에는 남기지 않는다.
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwardedFor || request.headers.get("x-real-ip")?.trim() || "unknown";
}

/** 비밀번호를 확인하고 맞으면 잠금 해제 세션 쿠키를 발급한다. */
export async function POST(request: NextRequest) {
  // 1. 우리 페이지에서 보낸 요청만 받는다.
  // 다른 사이트가 방문자 브라우저를 통해 비밀번호를 대신 시도하지 못하게 하기 위함이다.
  if (!isSameOriginRequest(request)) {
    return errorResponse(API_INVALID_REQUEST_MESSAGE, 403);
  }

  // 2. 비밀번호 비교 전에 시도 횟수를 센다.
  // 4자리는 경우의 수가 1만 개뿐이라 횟수 제한이 없으면 금방 맞힐 수 있다.
  // IP별 제한으로 한 곳의 연속 시도를 막고, 전체 제한으로 IP를 바꿔 가며 시도하는 것을 늦춘다.
  const ipAllowed = consumeRateLimit(
    `site-unlock:ip:${getClientIp(request)}`,
    SITE_UNLOCK_IP_MAX_ATTEMPTS,
    SITE_UNLOCK_WINDOW_MS,
  );
  const globalAllowed =
    ipAllowed &&
    consumeRateLimit(
      "site-unlock:global",
      SITE_UNLOCK_GLOBAL_MAX_ATTEMPTS,
      SITE_UNLOCK_WINDOW_MS,
    );

  if (!ipAllowed || !globalAllowed) {
    return errorResponse(SITE_UNLOCK_RATE_LIMITED_MESSAGE, 429, {
      "Retry-After": String(Math.ceil(SITE_UNLOCK_WINDOW_MS / 1_000)),
    });
  }

  // 3. 설정이 없으면 비교할 비밀번호가 없으므로 상세 원인 없이 서버 오류만 알린다.
  if (!isSiteAccessConfigured()) {
    console.error("SITE_ACCESS_PIN or API_ACCESS_TOKEN_SECRET is not configured.");
    return errorResponse("잠시 후 다시 시도해 주세요.", 500);
  }

  // 4. 본문 크기를 제한한 뒤 unknown으로 해석하고 형식을 검사한다.
  // 클라이언트 키패드를 거치지 않은 요청도 숫자 4자리가 아니면 비교하지 않고 400을 반환한다.
  const bodyText = await request.text();

  if (bodyText.length > MAX_BODY_BYTES) {
    return errorResponse(API_INVALID_REQUEST_MESSAGE, 400);
  }

  let body: unknown;

  try {
    body = JSON.parse(bodyText);
  } catch {
    return errorResponse(API_INVALID_REQUEST_MESSAGE, 400);
  }

  const pin = isRecord(body) ? body.pin : undefined;

  if (!isPinFormat(pin)) {
    return errorResponse(API_INVALID_REQUEST_MESSAGE, 400);
  }

  // 5. 비밀번호가 다르면 맞지 않았다는 사실만 알린다.
  if (!matchesSitePin(pin)) {
    return errorResponse(SITE_UNLOCK_MISMATCH_MESSAGE, 401);
  }

  // 6. 맞으면 잠금 해제 세션 쿠키를 발급한다.
  // 이후 페이지와 API 요청은 proxy가 이 쿠키를 확인해 통과시킨다.
  const response = new NextResponse(null, {
    status: 204,
    headers: { "Cache-Control": "no-store" },
  });
  await setSiteSessionCookie(response);

  return response;
}
