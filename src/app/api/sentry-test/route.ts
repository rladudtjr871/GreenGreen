import { NextResponse } from "next/server";

import { reportServerError } from "@/services/monitoring/serverErrorReporter";

// TODO: Sentry 연결 확인이 끝나면 이 Route를 삭제한다. 임시 테스트용이다.

/** 서버 인스턴스마다 테스트 오류를 한 번만 보내기 위한 표시다. */
let hasSentTestEvent = false;

/** Sentry 연결 확인용 테스트 오류를 실제 오류 보고 경로로 한 번 보낸다. */
export async function GET() {
  // 1. 인스턴스마다 한 번만 보낸다.
  // 토큰 없이 열려 있는 임시 경로라 반복 호출로 Sentry 무료 한도를 소모하지 못하게 하기 위함이다.
  const sentryEnabled = Boolean(process.env.SENTRY_DSN?.trim());

  if (sentryEnabled && !hasSentTestEvent) {
    hasSentTestEvent = true;
    // 2. 실제 T-Data 오류와 같은 reportServerError 경로를 사용해 flush까지 함께 검증한다.
    reportServerError(
      "Sentry connection test.",
      new Error("Sentry 연결 테스트 오류입니다. 무시해도 됩니다."),
      { kind: "test" },
    );
  }

  return NextResponse.json(
    { sentryEnabled },
    { headers: { "Cache-Control": "no-store" } },
  );
}
