export const CONTACT_TITLE_MAX_LENGTH = 100;
export const CONTACT_MESSAGE_MAX_LENGTH = 2_000;
export const CONTACT_CALLBACK_MAX_LENGTH = 100;

/**
 * 답변 연락처(전화번호·이메일) 입력 기능의 사용 여부다.
 * 개인정보 처리방침과 수집 동의 절차를 갖추기 전까지는 끄고, 화면과 서버 모두에서 받지 않는다.
 */
export const CONTACT_CALLBACK_ENABLED = false;

/** 답변 받을 연락 수단의 종류다. */
export const CONTACT_METHODS = ["phone", "email"] as const;

export type ContactMethod = (typeof CONTACT_METHODS)[number];

export type ContactRequest = {
  title: string;
  message: string;
  /** 답변 받을 연락 수단이다. */
  contactMethod: ContactMethod;
  /** 답변 받을 연락처 값이다. 입력하지 않으면 빈 문자열이다. */
  callback: string;
};

export type ContactFieldErrors = Partial<Record<keyof ContactRequest, string>>;
