/** 서비스 접근을 허용하는 국가 코드(ISO 3166-1 alpha-2) 목록이다. */
export const ALLOWED_COUNTRY_CODES: readonly string[] = ["KR"];

/** Vercel이 요청 IP를 기준으로 판별한 국가 코드를 넣어 주는 요청 헤더 이름이다. */
export const VERCEL_IP_COUNTRY_HEADER = "x-vercel-ip-country";

/** 허용되지 않은 국가에서 접근한 요청에 반환하는 사용자용 메시지다. */
export const COUNTRY_BLOCKED_MESSAGE =
  "이 서비스는 대한민국에서만 이용할 수 있습니다.";
