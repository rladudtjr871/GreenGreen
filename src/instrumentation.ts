import * as Sentry from "@sentry/nextjs";

import {
  scrubBreadcrumb,
  scrubEvent,
} from "@/services/monitoring/sentryScrubber";

/** 서버 시작 시 Sentry 오류 수집을 초기화한다. */
export async function register() {
  // 1. Node.js 서버 런타임에서만 초기화한다.
  // 브라우저에는 Sentry를 넣지 않아 사용자 위치가 담긴 화면 정보가 외부로 나가지 않게 한다.
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }

  // 2. DSN이 없으면 초기화하지 않는다.
  // 로컬 개발 환경에서는 Sentry 없이 서버 로그만으로 동작하게 하기 위함이다.
  const dsn = process.env.SENTRY_DSN?.trim();

  if (!dsn) {
    return;
  }

  // 3. 오류 이벤트만 수집하고 개인정보와 요청 상세는 보내지 않는다.
  // 성능 추적(tracing)은 사용하지 않아 무료 한도와 외부 전송량을 줄인다.
  Sentry.init({
    dsn,
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    // 사용자 정보, 쿠키(접근 토큰), 헤더, 요청·응답 본문, query string(지도 bounds·API Key),
    // 스택 프레임 지역 변수(API Key가 담긴 URL 등)를 모두 수집하지 않는다.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      stackFrameVariables: false,
    },
    tracesSampleRate: 0,
    beforeBreadcrumb: scrubBreadcrumb,
    beforeSend: scrubEvent,
  });
}

/** Route Handler, 서버 컴포넌트에서 처리되지 않은 오류를 Sentry로 보낸다. */
export const onRequestError = Sentry.captureRequestError;
