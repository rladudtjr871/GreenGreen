import { TDATA_AUTHOR } from "@/constants/dataSource";

/** 지도 위 출처 표시에 쓰는 짧은 문구를 만든다. */
export function useDataAttribution() {
  // 지도 위 공간이 좁아 저작물 제목은 /terms에 두고, 저작자·출처·비공식 여부만 짧게 노출한다.
  const label = `출처: ${TDATA_AUTHOR}, T-Data · 비공식 서비스`;

  return { label };
}
