import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import {
  ALLOWED_COUNTRY_CODES,
  COUNTRY_BLOCKED_MESSAGE,
  FOREIGN_EMPTY_LIST_API_PATHS,
  FOREIGN_EMPTY_SIGNAL_API_PATH_PREFIX,
  FOREIGN_SIGNAL_UNAVAILABLE_MESSAGE,
  SERVICE_AVAILABILITY_API_PATH,
  VERCEL_IP_COUNTRY_HEADER,
} from "@/constants/countryAccess";
import type { ServiceAvailability } from "@/types/serviceAvailability";

/** 요청 IP의 국가가 허용 목록에 없으면 true를 반환한다. */
export function isForeignRequest(request: NextRequest): boolean {
  // 1. Vercel이 판별한 국가 코드 헤더를 읽는다.
  // Vercel은 이 헤더를 클라이언트가 보낸 값으로 덮어쓰지 않고 직접 채워 넣으므로 위조할 수 없다.
  const countryCode = request.headers.get(VERCEL_IP_COUNTRY_HEADER)?.trim().toUpperCase();

  // 2. 헤더가 없으면 국내 요청으로 본다.
  // 로컬 개발 서버처럼 Vercel 밖에서 실행될 때는 헤더가 없으므로, 여기서 막으면 개발이 불가능해진다.
  if (!countryCode) {
    return false;
  }

  // 3. 허용 목록에 없는 국가만 해외 요청으로 판단한다.
  return !ALLOWED_COUNTRY_CODES.includes(countryCode);
}

/** 해외 API 요청에 데이터 대신 빈 응답이나 차단 응답을 만든다. */
export function createForeignApiResponse(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const isGet = request.method === "GET";

  // 1. 빈 응답이 브라우저나 CDN에 캐시되지 않게 한다.
  // 캐시되면 국내 사용자에게 빈 데이터가 재사용될 수 있기 때문이다.
  const headers = { "Cache-Control": "no-store" };

  // 2. 서비스 이용 가능 여부 API는 이용 불가로 응답한다.
  // 화면이 이 값을 보고 "해외에서는 서비스 이용이 불가합니다." 안내를 띄운다.
  if (isGet && pathname === SERVICE_AVAILABILITY_API_PATH) {
    const availability: ServiceAvailability = { isAvailable: false };
    return NextResponse.json(availability, { headers });
  }

  // 3. 교차로, 화장실, 휴지통 목록은 빈 배열로 반환한다.
  // 오류 대신 "주변에 데이터 없음"과 같은 정상 응답으로 내려 화면이 오류 상태가 되지 않게 한다.
  if (isGet && FOREIGN_EMPTY_LIST_API_PATHS.includes(pathname)) {
    return NextResponse.json([], { headers });
  }

  // 4. 신호 API는 국내의 "신호정보 없음"과 같은 404로 반환한다.
  // 클라이언트가 이미 404를 오류가 아닌 데이터 없음 상태로 처리하므로 화면 수정 없이 안내가 표시된다.
  if (isGet && pathname.startsWith(FOREIGN_EMPTY_SIGNAL_API_PATH_PREFIX)) {
    return NextResponse.json(
      { message: FOREIGN_SIGNAL_UNAVAILABLE_MESSAGE },
      { status: 404, headers },
    );
  }

  // 5. 그 밖의 API(문의 메일 등)는 403으로 차단한다.
  // 해외에서 문의 메일 발송 같은 외부 서비스 호출을 소모하지 못하게 하기 위함이다.
  return NextResponse.json(
    { message: COUNTRY_BLOCKED_MESSAGE },
    { status: 403, headers },
  );
}
