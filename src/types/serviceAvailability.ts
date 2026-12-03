/** 현재 접속 국가에서 서비스를 이용할 수 있는지 나타내는 내부 모델이다. */
export type ServiceAvailability = {
  /** 국내 접속이면 true, 해외 접속이면 false다. */
  isAvailable: boolean;
};
