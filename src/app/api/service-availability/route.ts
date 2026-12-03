import { NextResponse } from "next/server";

import type { ServiceAvailability } from "@/types/serviceAvailability";

/** 현재 접속 국가에서 서비스를 이용할 수 있는지 반환한다. */
export async function GET() {
  // 해외 요청은 proxy가 이 Route Handler까지 오기 전에 이용 불가로 응답한다.
  // 여기까지 도달한 요청은 국내(또는 국가 헤더가 없는 로컬 개발) 요청이므로 항상 이용 가능으로 응답한다.
  // 접속 위치에 따라 응답이 달라지므로 브라우저나 CDN에 캐시되지 않게 한다.
  const availability: ServiceAvailability = { isAvailable: true };

  return NextResponse.json(availability, {
    headers: { "Cache-Control": "no-store" },
  });
}
