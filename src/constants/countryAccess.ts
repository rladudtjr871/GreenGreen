/** 서비스 데이터를 제공하는 국가 코드(ISO 3166-1 alpha-2) 목록이다. */
export const ALLOWED_COUNTRY_CODES: readonly string[] = ["KR"];

/** Vercel이 요청 IP를 기준으로 판별한 국가 코드를 넣어 주는 요청 헤더 이름이다. */
export const VERCEL_IP_COUNTRY_HEADER = "x-vercel-ip-country";

/** 해외 요청에 빈 배열을 반환하는 목록 API 경로다. (교차로, 화장실, 휴지통) */
export const FOREIGN_EMPTY_LIST_API_PATHS: readonly string[] = [
  "/api/intersections",
  "/api/restrooms",
  "/api/trash-bins",
];

/** 해외 요청에 "신호정보 없음"을 반환하는 신호 API 경로 prefix다. */
export const FOREIGN_EMPTY_SIGNAL_API_PATH_PREFIX = "/api/signals/";

/** 현재 접속 국가에서 서비스를 이용할 수 있는지 알려 주는 API 경로다. */
export const SERVICE_AVAILABILITY_API_PATH = "/api/service-availability";

/** 해외 요청의 신호 API에 반환하는 메시지다. 국내의 신호정보 없음(404) 응답과 같은 문구를 쓴다. */
export const FOREIGN_SIGNAL_UNAVAILABLE_MESSAGE = "현재 제공되는 신호정보가 없습니다.";

/** 해외 요청이 그 밖의 API(문의 등)를 호출할 때 반환하는 사용자용 메시지다. */
export const COUNTRY_BLOCKED_MESSAGE =
  "이 서비스는 대한민국에서만 이용할 수 있습니다.";
