"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchServiceAvailability } from "@/services/greenGreenApi";

/** 현재 접속 국가에서 서비스를 이용할 수 없으면 안내를 띄우도록 상태를 제공한다. */
export function useServiceRegionNotice() {
  // 1. 접속 국가는 한 화면을 보는 동안 바뀌지 않으므로 한 번만 조회한다.
  const availabilityQuery = useQuery({
    queryKey: ["serviceAvailability"],
    queryFn: fetchServiceAvailability,
    staleTime: Infinity,
  });

  // 2. 서버가 명시적으로 이용 불가라고 답한 경우에만 안내를 띄운다.
  // 조회 중이거나 일시적 오류일 때 국내 사용자에게 잘못된 안내가 뜨지 않게 하기 위함이다.
  const isUnavailable = availabilityQuery.data?.isAvailable === false;

  return { isUnavailable };
}
