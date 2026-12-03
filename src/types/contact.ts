export const CONTACT_TITLE_MAX_LENGTH = 100;
export const CONTACT_MESSAGE_MAX_LENGTH = 2_000;
export const CONTACT_CALLBACK_MAX_LENGTH = 100;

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
