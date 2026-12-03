/** 실시간 신호와 교차로 데이터의 저작자다. */
export const TDATA_AUTHOR = "서울특별시";

/** 저작자 표시에 함께 쓰는 데이터 제공 플랫폼 이름이다. */
export const TDATA_PLATFORM_NAME = "서울교통빅데이터플랫폼(T-Data)";

/** 저작자 표시에 링크로 연결하는 데이터 제공 플랫폼 주소다. */
export const TDATA_PLATFORM_URL = "https://t-data.seoul.go.kr/";

/** 서비스에서 이용하는 T-Data 저작물 제목과 이용 용도다. */
export const TDATA_WORKS = [
  {
    title: "교차로 Map 정보",
    usage: "지도의 신호 교차로 위치와 이름 표시",
  },
  {
    title: "(실시간) 신호제어기 신호정보 및 잔여시간 현시 정보 서비스",
    usage: "선택한 교차로의 방향별 보행신호와 잔여시간 표시",
  },
] as const;
