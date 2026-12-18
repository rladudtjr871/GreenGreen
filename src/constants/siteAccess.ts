/** 사이트 잠금 해제 비밀번호의 자릿수다. */
export const SITE_ACCESS_PIN_LENGTH = 4;

/** 잠금 해제 세션을 저장하는 httpOnly 쿠키 이름이다. */
export const SITE_ACCESS_COOKIE_NAME = "gg_site";
/** 잠금 해제 세션의 유효 시간(초)이다. 개인용이므로 자주 다시 입력하지 않도록 길게 둔다. */
export const SITE_ACCESS_SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;

/** 잠금 화면 페이지 경로다. 잠긴 상태의 페이지 요청은 주소를 유지한 채 이 페이지를 보여준다. */
export const SITE_UNLOCK_PAGE_PATH = "/unlock";
/** 비밀번호를 확인하고 잠금 해제 세션을 발급하는 API 경로다. */
export const SITE_UNLOCK_API_PATH = "/api/unlock";

/** 같은 IP가 구간 안에서 비밀번호를 시도할 수 있는 최대 횟수다. */
export const SITE_UNLOCK_IP_MAX_ATTEMPTS = 5;
/** 서버 인스턴스 전체에서 구간 안에 허용하는 최대 시도 횟수다. IP를 바꿔 가며 시도하는 것을 늦춘다. */
export const SITE_UNLOCK_GLOBAL_MAX_ATTEMPTS = 20;
/** 비밀번호 시도 횟수를 세는 구간 길이(ms)다. */
export const SITE_UNLOCK_WINDOW_MS = 15 * 60 * 1_000;

/** 비밀번호가 맞지 않을 때 보여주는 안내다. */
export const SITE_UNLOCK_MISMATCH_MESSAGE = "비밀번호가 일치하지 않습니다.";
/** 시도 횟수를 넘었을 때 보여주는 안내다. */
export const SITE_UNLOCK_RATE_LIMITED_MESSAGE =
  "입력 가능 횟수를 초과하였습니다.\n잠시 후 다시 시도해 주세요.";
