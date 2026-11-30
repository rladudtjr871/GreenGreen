import type { Breadcrumb, ErrorEvent } from "@sentry/nextjs";

/** URL에서 query string과 hash를 제거하고, 해석할 수 없으면 null을 반환한다. */
export function stripUrlQuery(url: string): string | null {
  // T-Data 요청 URL에는 API Key가, 내부 API URL에는 지도 bounds가 query string으로 들어가므로
  // 경로만 남기고 나머지는 외부 서비스로 보내지 않는다.
  try {
    const parsed = new URL(url, "http://localhost");
    return url.startsWith("/") ? parsed.pathname : `${parsed.origin}${parsed.pathname}`;
  } catch {
    return null;
  }
}

/** 브레드크럼에 남는 요청 URL에서 query string을 제거한다. */
export function scrubBreadcrumb(breadcrumb: Breadcrumb): Breadcrumb | null {
  // 1. fetch·http 브레드크럼은 외부 API 호출 URL을 data.url에 담는다.
  // API Key가 query string에 들어가는 T-Data 호출이 그대로 전송되지 않게 경로만 남긴다.
  const url = breadcrumb.data?.url;

  if (typeof url === "string") {
    const scrubbedUrl = stripUrlQuery(url);
    // 2. 해석할 수 없는 URL은 안전하게 제거할 방법이 없으므로 브레드크럼 자체를 버린다.
    if (scrubbedUrl === null) {
      return null;
    }
    breadcrumb.data = { ...breadcrumb.data, url: scrubbedUrl };
  }

  return breadcrumb;
}

/** Sentry로 보내기 전 요청 정보에서 쿠키, 헤더, query string을 제거한다. */
export function scrubEvent(event: ErrorEvent): ErrorEvent {
  // 1. 요청 정보에는 접근 토큰 쿠키와 지도 bounds query가 들어 있을 수 있어 경로만 남긴다.
  if (event.request) {
    const scrubbedUrl = event.request.url ? stripUrlQuery(event.request.url) : null;
    event.request = {
      method: event.request.method,
      ...(scrubbedUrl ? { url: scrubbedUrl } : {}),
    };
  }

  // 2. 이벤트에 함께 실린 브레드크럼도 같은 규칙으로 정리한다.
  // beforeBreadcrumb를 거치지 않고 추가된 브레드크럼이 있을 수 있기 때문이다.
  if (event.breadcrumbs) {
    event.breadcrumbs = event.breadcrumbs
      .map((breadcrumb) => scrubBreadcrumb(breadcrumb))
      .filter((breadcrumb): breadcrumb is Breadcrumb => breadcrumb !== null);
  }

  return event;
}
