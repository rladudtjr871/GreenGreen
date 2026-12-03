import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  reactStrictMode: true,
  /** 모든 응답에 공통 보안 헤더를 붙인다. */
  async headers() {
    // 현재 위치 기능을 제공하지 않으므로 브라우저 위치 권한 요청 자체를 차단한다.
    // 코드나 외부 스크립트(NAVER SDK 등)가 위치를 요청해도 브라우저가 거부해
    // 서비스가 기기 위치정보를 수집하지 않는다는 점을 기술적으로 보장한다.
    return [
      {
        source: "/:path*",
        headers: [{ key: "Permissions-Policy", value: "geolocation=()" }],
      },
    ];
  },
};

/** Sentry 빌드 플러그인이 다루는 조직과 프로젝트 slug다. 비밀값이 아니다. */
const SENTRY_ORG = "greengreen";
const SENTRY_PROJECT = "green-green";

// 1. Auth Token이 있는 빌드(Vercel)에서만 source map을 만들고 Sentry로 올린다.
// 로컬 빌드에서는 토큰이 없으므로 source map 생성과 업로드를 모두 건너뛴다.
// Token은 SENTRY_AUTH_TOKEN 환경변수로만 받고 NEXT_PUBLIC_ prefix를 붙이지 않는다.
const hasSentryAuthToken = Boolean(process.env.SENTRY_AUTH_TOKEN?.trim());

// 2. 업로드 목적의 설정만 켜고, 서버 의존성 자동 계측(buildTimeInstrumentation)은 끈다.
// 오류 수집은 src/instrumentation.ts의 명시적 설정만 사용하기 위함이다.
export default withSentryConfig(nextConfig, {
  org: SENTRY_ORG,
  project: SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  // Sentry로 빌드 플러그인 사용 통계를 보내지 않는다.
  telemetry: false,
  silent: !process.env.CI,
  sourcemaps: {
    disable: !hasSentryAuthToken,
    // 업로드 후 source map을 배포 결과물에서 지워 원본 코드가 브라우저에 공개되지 않게 한다.
    deleteSourcemapsAfterUpload: true,
  },
  buildTimeInstrumentation: false,
  /** 업로드 실패가 배포 실패로 이어지지 않도록 경고만 남긴다. */
  errorHandler: (error: Error) => {
    console.warn("Sentry source map upload failed.", error.message);
  },
});
