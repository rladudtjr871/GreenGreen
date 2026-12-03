import * as Sentry from "@sentry/nextjs";
import { after } from "next/server";

/** 응답 후 Sentry 전송 대기열을 비울 때 기다리는 최대 시간(ms)이다. */
const SENTRY_FLUSH_TIMEOUT_MS = 2_000;

/** 서버 오류와 함께 남길 부가 정보다. 비밀값, 요청 URL, 사용자 좌표는 넣지 않는다. */
export type ServerErrorContext = Record<string, string | number | null>;

/** 서버 오류를 서버 로그와 Sentry에 함께 기록한다. */
export function reportServerError(
  label: string,
  error: unknown,
  context: ServerErrorContext = {},
) {
  // 1. Vercel 함수 로그에 먼저 남긴다.
  // Sentry가 설정되지 않은 로컬 환경이나 Sentry 장애 시에도 원인을 확인할 수 있게 하기 위함이다.
  console.error(label, context, error);

  // 2. Sentry에 같은 정보를 보낸다.
  // Vercel 무료 요금제는 로그 보관 기간이 짧아 지난 오류를 되짚어 보려면 별도 보관소가 필요하다.
  // SENTRY_DSN이 없으면 Sentry.init이 비활성화되어 이 호출은 아무것도 보내지 않는다.
  Sentry.withScope((scope) => {
    scope.setTag("error.label", label);
    scope.setContext("details", context);
    Sentry.captureException(error);
  });

  // 3. 응답을 보낸 뒤 전송 대기열을 비운다.
  // Vercel 서버 함수는 응답 직후 멈출 수 있어 flush 없이 두면 오류가 전송되지 않고 사라질 수 있다.
  // after는 요청 처리 중에만 호출할 수 있으므로, 요청 밖(서버 시작 등)에서는 flush를 생략한다.
  try {
    after(() => Sentry.flush(SENTRY_FLUSH_TIMEOUT_MS));
  } catch {
    // 요청 범위 밖 호출은 서버 로그만으로 충분하다.
  }
}
