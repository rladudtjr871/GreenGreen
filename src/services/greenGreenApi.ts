import type { Intersection } from "@/types/intersection";
import type { MapBounds } from "@/types/map";
import type { TrashBin, TrashBinDataVersion } from "@/types/trashBin";
import type { Restroom } from "@/types/restroom";
import type {
  PedestrianSignal,
  PedestrianSignalDirection,
} from "@/types/signal";
import type { ContactRequest } from "@/types/contact";
import type { ServiceAvailability } from "@/types/serviceAvailability";
import { USER_ERROR_MESSAGE } from "@/constants/messages";
import { SERVICE_AVAILABILITY_API_PATH } from "@/constants/countryAccess";
import {
  SITE_UNLOCK_API_PATH,
  SITE_UNLOCK_MISMATCH_MESSAGE,
  SITE_UNLOCK_RATE_LIMITED_MESSAGE,
} from "@/constants/siteAccess";

/** 교차로에 제공되는 신호정보가 없을 때(404) 보여주는 안내다. 오류가 아닌 데이터 없음 상태다. */
const SIGNAL_UNAVAILABLE_MESSAGE = "현재 제공되는 신호정보가 없습니다.";

/** 내부 API가 실패 응답을 반환했을 때 HTTP 상태 코드를 함께 전달하는 오류다. */
export class ApiResponseError extends Error {
  constructor(
    /** 서버가 보낸 상세 메시지다. 로그 확인용이며 화면에는 그대로 보여주지 않는다. */
    message: string,
    /** 내부 API가 반환한 HTTP 상태 코드다. */
    public readonly status: number,
    /** 화면에 보여줘도 되는 안내 문구다. 없으면 공통 오류 문구를 보여준다. */
    public readonly userMessage?: string,
  ) {
    super(message);
    this.name = "ApiResponseError";
  }
}

/** 오류를 화면에 보여줄 문구로 바꾼다. 의도적으로 허용한 안내가 아니면 공통 오류 문구를 쓴다. */
export function toUserErrorMessage(error: unknown): string {
  // 외부 API 연결 실패 같은 상세 원인은 사용자가 알 필요가 없어 화면에는 공통 문구만 보여준다.
  // 상세 원인은 서버 로그, 브라우저 콘솔, 개발자도구 네트워크 탭의 응답 본문으로 확인한다.
  if (error instanceof ApiResponseError && error.userMessage) {
    return error.userMessage;
  }

  return USER_ERROR_MESSAGE;
}

/** 응답 형식 오류를 브라우저 콘솔에 남기고 오류를 던진다. */
function throwInvalidResponse(label: string): never {
  console.error(label);
  throw new Error(label);
}

/** 값이 배열이 아닌 일반 객체인지 확인한다. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** 값이 문자열 또는 null인지 확인한다. */
function isNullableString(value: unknown): value is string | null {
  return typeof value === "string" || value === null;
}

/** 응답 값이 교차로 모델 형태인지 확인한다. */
function isIntersection(value: unknown): value is Intersection {
  if (!isRecord(value) || !isRecord(value.coordinate)) {
    return false;
  }

  return (
    typeof value.intersectionId === "string" &&
    typeof value.name === "string" &&
    typeof value.coordinate.latitude === "number" &&
    typeof value.coordinate.longitude === "number"
  );
}

/** 응답 값이 휴지통 모델 형태인지 확인한다. */
function isTrashBin(value: unknown): value is TrashBin {
  if (!isRecord(value) || !isRecord(value.coordinate)) {
    return false;
  }

  return (
    typeof value.trashBinId === "string" &&
    typeof value.name === "string" &&
    typeof value.city === "string" &&
    typeof value.district === "string" &&
    typeof value.address === "string" &&
    typeof value.detail === "string" &&
    typeof value.trashBinType === "string" &&
    typeof value.managingOrganization === "string" &&
    typeof value.coordinate.latitude === "number" &&
    typeof value.coordinate.longitude === "number"
  );
}

/** 응답 값이 화장실 모델 형태인지 확인한다. */
function isRestroom(value: unknown): value is Restroom {
  if (!isRecord(value) || !isRecord(value.coordinate)) {
    return false;
  }

  return (
    typeof value.restroomId === "string" &&
    typeof value.name === "string" &&
    isNullableString(value.district) &&
    isNullableString(value.roadAddress) &&
    isNullableString(value.lotAddress) &&
    isNullableString(value.restroomType) &&
    isNullableString(value.openingHours) &&
    isNullableString(value.availability) &&
    isNullableString(value.accessibleAvailability) &&
    isNullableString(value.locationCategory) &&
    isNullableString(value.closedDays) &&
    isNullableString(value.facilities) &&
    isNullableString(value.safetyFacilities) &&
    isNullableString(value.telephone) &&
    isNullableString(value.note) &&
    typeof value.coordinate.latitude === "number" &&
    typeof value.coordinate.longitude === "number"
  );
}

/** 응답 값이 방향별 보행 신호 형태인지 확인한다. */
function isSignalDirection(value: unknown): value is PedestrianSignalDirection {
  return (
    isRecord(value) &&
    typeof value.direction === "string" &&
    typeof value.label === "string" &&
    typeof value.state === "string" &&
    (typeof value.remainingSeconds === "number" ||
      value.remainingSeconds === null)
  );
}

/** 응답 값이 교차로 보행 신호 모델 형태인지 확인한다. */
function isPedestrianSignal(value: unknown): value is PedestrianSignal {
  return (
    isRecord(value) &&
    typeof value.intersectionId === "string" &&
    typeof value.observedAt === "string" &&
    typeof value.receivedAt === "string" &&
    typeof value.isStale === "boolean" &&
    Array.isArray(value.directions) &&
    value.directions.every(isSignalDirection)
  );
}

/** 진행 중인 접근 토큰 재발급 요청으로, 동시에 실패한 여러 요청이 재발급을 한 번만 하도록 공유한다. */
let accessTokenRefreshPromise: Promise<boolean> | null = null;

/** 서버에 익명 접근 토큰 재발급을 요청하고 성공 여부를 반환한다. */
async function refreshAccessToken(): Promise<boolean> {
  // 1. 이미 재발급 중이면 같은 요청을 기다린다.
  // 지도 레이어 여러 개가 동시에 401을 받아도 재발급 요청이 하나만 나가게 하기 위함이다.
  if (!accessTokenRefreshPromise) {
    accessTokenRefreshPromise = fetch("/api/session", {
      method: "POST",
      cache: "no-store",
    })
      .then((response) => response.ok)
      .catch(() => false)
      .finally(() => {
        accessTokenRefreshPromise = null;
      });
  }

  return accessTokenRefreshPromise;
}

/** 내부 API를 호출하고 접근 토큰 만료(401)면 토큰을 재발급한 뒤 한 번만 다시 요청한다. */
async function fetchWithAccessToken(
  input: string,
  init?: RequestInit,
): Promise<Response> {
  // 1. 먼저 현재 쿠키의 토큰으로 요청한다.
  const response = await fetch(input, init);

  if (response.status !== 401) {
    return response;
  }

  // 2. 홈 화면 웹앱은 페이지를 다시 불러오지 않고 이어 쓰는 경우가 많아
  // 페이지 요청 때 발급된 토큰이 만료된 채 남을 수 있으므로 API 경로로 재발급한다.
  // 재발급에 실패하면 원래 401 응답을 그대로 돌려줘 기존 오류 안내를 유지한다.
  const isRefreshed = await refreshAccessToken();

  if (!isRefreshed) {
    return response;
  }

  // 3. 새 쿠키로 한 번만 재시도한다.
  // 계속 401이면 반복 재시도하지 않고 그 응답을 오류로 처리한다.
  return fetch(input, init);
}

/** JSON 응답을 해석하고 실패 응답은 서버 메시지로 오류를 던진다. */
async function parseApiResponse(response: Response): Promise<unknown> {
  let payload: unknown;

  // 1. 성공 여부와 관계없이 JSON 본문을 먼저 해석한다.
  // 실패 응답에 포함된 서버 메시지도 동일한 경로로 사용자에게 전달하기 위함이다.
  try {
    payload = await response.json();
  } catch {
    throwInvalidResponse("서버 응답을 확인할 수 없습니다.");
  }

  // 2. HTTP 오류는 서버 메시지를 담은 오류로 바꾼다.
  // 서버 메시지는 원인 확인용으로 콘솔에 남기고, 화면에는 toUserErrorMessage로 공통 문구만 보여준다.
  if (!response.ok) {
    const message =
      isRecord(payload) && typeof payload.message === "string"
        ? payload.message
        : "요청을 처리하는 중 문제가 발생했습니다.";

    // 신호정보 없음(404)은 오류가 아니므로 콘솔에 남기지 않는다.
    // 요청 URL의 query string(지도 범위)은 남기지 않고 경로만 기록한다.
    if (response.status !== 404) {
      console.error("API request failed.", {
        path: response.url ? new URL(response.url).pathname : "",
        status: response.status,
        message,
      });
    }

    throw new ApiResponseError(message, response.status);
  }

  return payload;
}

/** 지도 경계 안의 교차로 목록을 내부 API에서 조회한다. */
export async function fetchIntersections(
  bounds: MapBounds,
): Promise<Intersection[]> {
  // 1. 현재 지도 범위를 내부 Route Handler의 쿼리 문자열로 변환한다.
  const searchParams = new URLSearchParams({
    north: String(bounds.north),
    east: String(bounds.east),
    south: String(bounds.south),
    west: String(bounds.west),
  });
  // 2. 서버 응답을 받은 뒤 런타임 형태까지 검증한다.
  // TypeScript 타입만으로는 네트워크 응답을 보장할 수 없기 때문이다.
  const response = await fetchWithAccessToken(`/api/intersections?${searchParams.toString()}`);
  const payload = await parseApiResponse(response);

  if (!Array.isArray(payload) || !payload.every(isIntersection)) {
    throwInvalidResponse("교차로 응답 형식이 올바르지 않습니다.");
  }

  return payload;
}

/** 지도 경계 안의 휴지통 목록을 데이터 버전별로 내부 API에서 조회한다. */
export async function fetchTrashBins(
  bounds: MapBounds,
  version: TrashBinDataVersion,
): Promise<TrashBin[]> {
  // 1. 현재 지도 경계를 Route Handler 쿼리로 변환한다.
  // 서버가 전국 스냅샷을 필터링하므로 브라우저에는 화면 안의 행만 전달된다.
  const searchParams = new URLSearchParams({
    north: String(bounds.north),
    east: String(bounds.east),
    south: String(bounds.south),
    west: String(bounds.west),
    version,
  });

  // 2. 응답 구조를 런타임에서도 검증해 손상된 마커 데이터가 지도에 전달되지 않게 한다.
  const response = await fetchWithAccessToken(`/api/trash-bins?${searchParams.toString()}`);
  const payload = await parseApiResponse(response);

  if (!Array.isArray(payload) || !payload.every(isTrashBin)) {
    throwInvalidResponse("휴지통 응답 형식이 올바르지 않습니다.");
  }

  return payload;
}

/** 지도 경계 안의 화장실 목록을 내부 API에서 조회한다. */
export async function fetchRestrooms(
  bounds: MapBounds,
): Promise<Restroom[]> {
  // 1. 현재 지도 경계를 Route Handler 쿼리로 변환한다.
  // 서버에서 화면 안의 행만 선별해 브라우저의 데이터 처리량을 제한한다.
  const searchParams = new URLSearchParams({
    north: String(bounds.north),
    east: String(bounds.east),
    south: String(bounds.south),
    west: String(bounds.west),
  });

  // 2. 응답 구조를 런타임에서도 검증한다.
  // 정적 데이터 형식이 변경되어도 잘못된 마커가 만들어지기 전에 오류로 처리한다.
  const response = await fetchWithAccessToken(`/api/restrooms?${searchParams.toString()}`);
  const payload = await parseApiResponse(response);

  if (!Array.isArray(payload) || !payload.every(isRestroom)) {
    throwInvalidResponse("화장실 응답 형식이 올바르지 않습니다.");
  }

  return payload;
}

/** 선택한 교차로의 실시간 보행 신호를 캐시 없이 조회한다. */
export async function fetchPedestrianSignal(
  intersectionId: string,
): Promise<PedestrianSignal> {
  // 1. 교차로 ID를 URL 인코딩하고 실시간 응답이 브라우저 캐시에 남지 않게 요청한다.
  const response = await fetchWithAccessToken(
    `/api/signals/${encodeURIComponent(intersectionId)}`,
    { cache: "no-store" },
  );

  // 2. 응답이 도착한 순간의 브라우저 시각을 카운트다운 기준으로 기록한다.
  // 화면에 노출하는 값은 T-Data 잔여시간이므로, T-Data 값이 만들어지기 전인 요청 구간은 차감하지 않는다.
  // 서버 시계로 찍힌 receivedAt을 기기 시계와 비교하면 두 시계 차이만큼 카운트다운이 멈추거나 건너뛰므로 기기 시계로 통일한다.
  const respondedAt = new Date().toISOString();

  // 3. 안전 표시와 카운트다운에 필요한 필드가 모두 있는지 확인한다.
  // 신호정보 없음(404)은 오류가 아닌 상태이므로 화면에 그대로 안내할 문구를 붙인다.
  let payload: unknown;

  try {
    payload = await parseApiResponse(response);
  } catch (error) {
    if (error instanceof ApiResponseError && error.status === 404) {
      throw new ApiResponseError(error.message, 404, SIGNAL_UNAVAILABLE_MESSAGE);
    }

    throw error;
  }

  if (!isPedestrianSignal(payload)) {
    throwInvalidResponse("신호정보 응답 형식이 올바르지 않습니다.");
  }

  // 4. 화면의 카운트다운과 stale 판단이 모두 같은 기기 시계를 기준으로 동작하도록 수신 시각을 바꾼다.
  return { ...payload, receivedAt: respondedAt };
}

/** 현재 접속 국가에서 서비스를 이용할 수 있는지 내부 API에서 조회한다. */
export async function fetchServiceAvailability(): Promise<ServiceAvailability> {
  // 1. 접속 위치에 따라 응답이 달라지므로 브라우저 캐시를 쓰지 않는다.
  // 토큰이 필요 없는 API라 재발급 흐름(fetchWithAccessToken)을 거치지 않는다.
  const response = await fetch(SERVICE_AVAILABILITY_API_PATH, { cache: "no-store" });
  const payload = await parseApiResponse(response);

  // 2. 응답 형태를 런타임에서도 확인한다.
  if (!isRecord(payload) || typeof payload.isAvailable !== "boolean") {
    throwInvalidResponse("서비스 이용 가능 여부 응답 형식이 올바르지 않습니다.");
  }

  return { isAvailable: payload.isAvailable };
}

/** 문의 내용을 내부 문의 API로 전송하고 결과 메시지를 반환한다. */
export async function sendContactInquiry(
  contactRequest: ContactRequest,
): Promise<string> {
  // 1. 문의 내용은 외부 서비스가 아닌 프로젝트 Route Handler로만 전달한다.
  // 서버가 입력을 다시 검증하고 EmailJS Public Key를 노출하지 않은 채 전송하기 위함이다.
  const response = await fetchWithAccessToken("/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(contactRequest),
  });

  // 2. 공통 응답 처리로 서버가 반환한 성공 또는 실패 메시지를 일관되게 사용한다.
  const payload = await parseApiResponse(response);

  if (!isRecord(payload) || typeof payload.message !== "string") {
    throwInvalidResponse("문의 전송 결과를 확인할 수 없습니다.");
  }

  return payload.message;
}

/** 잠금 해제 비밀번호를 내부 API로 보내 확인하고, 맞지 않으면 안내 문구를 담은 오류를 던진다. */
export async function unlockSite(pin: string): Promise<void> {
  // 1. 비밀번호는 프로젝트 Route Handler로만 보낸다.
  // 비교는 서버에서만 하고, 성공하면 서버가 httpOnly 세션 쿠키를 심는다.
  // 잠금 해제 전에는 접근 토큰이 없으므로 재발급 흐름(fetchWithAccessToken)을 거치지 않는다.
  const response = await fetch(SITE_UNLOCK_API_PATH, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pin }),
    cache: "no-store",
  });

  if (response.ok) {
    return;
  }

  // 2. 불일치(401)와 횟수 초과(429)는 화면에 그대로 안내하고, 그 밖의 오류는 공통 문구를 쓴다.
  // 서버 원본 메시지 대신 클라이언트에 정해 둔 문구만 사용자에게 보여주기 위함이다.
  const userMessage =
    response.status === 401
      ? SITE_UNLOCK_MISMATCH_MESSAGE
      : response.status === 429
        ? SITE_UNLOCK_RATE_LIMITED_MESSAGE
        : undefined;

  throw new ApiResponseError("Site unlock failed.", response.status, userMessage);
}
