import {
  CONTACT_CALLBACK_MAX_LENGTH,
  CONTACT_METHODS,
  type ContactMethod,
} from "@/types/contact";

/** 연락 수단별 화면 표시 이름이다. 메일 본문에도 같은 이름을 사용한다. */
export const CONTACT_METHOD_LABELS: Record<ContactMethod, string> = {
  phone: "연락처",
  email: "이메일",
};

/** 전화번호에 허용하는 문자(숫자, 공백, 하이픈, 괄호, +)다. */
const PHONE_ALLOWED_PATTERN = /^[0-9+\-\s()]+$/;
const PHONE_MIN_DIGITS = 8;
const PHONE_MAX_DIGITS = 15;

/** "@"와 도메인의 "."을 포함하고, 공백과 HTML 특수문자(<>"'&)는 허용하지 않는 이메일 형식이다. */
const EMAIL_PATTERN = /^[^\s@<>"'&]+@[^\s@<>"'&]+\.[^\s@<>"'&]+$/;

/** 값이 허용된 연락 수단인지 확인한다. */
export function isContactMethod(value: unknown): value is ContactMethod {
  return CONTACT_METHODS.some((method) => method === value);
}

/** 선택한 연락 수단에 맞게 연락처 값을 검사하고, 문제가 있으면 오류 문구를 반환한다. */
export function validateContactCallback(
  method: ContactMethod,
  callback: string,
): string | undefined {
  // 1. 연락처는 선택 입력이므로 비어 있으면 통과시킨다.
  // 답변이 필요 없는 의견도 연락처 없이 보낼 수 있게 하기 위함이다.
  if (!callback) {
    return undefined;
  }

  // 2. 길이를 먼저 제한해 지나치게 긴 값이 메일 템플릿으로 넘어가지 않게 한다.
  if (callback.length > CONTACT_CALLBACK_MAX_LENGTH) {
    return `연락처는 ${CONTACT_CALLBACK_MAX_LENGTH}자 이하로 입력해 주세요.`;
  }

  // 3. 선택한 수단과 실제 값이 맞는지 가볍게 확인한다.
  // 번호 형식은 국가·지역마다 달라 허용 문자와 숫자 개수만 본다.
  if (method === "phone") {
    const digitCount = callback.replace(/\D/g, "").length;

    if (
      !PHONE_ALLOWED_PATTERN.test(callback) ||
      digitCount < PHONE_MIN_DIGITS ||
      digitCount > PHONE_MAX_DIGITS
    ) {
      return "연락처를 숫자로 정확히 입력해 주세요.";
    }

    return undefined;
  }

  if (!EMAIL_PATTERN.test(callback)) {
    return "이메일 주소를 정확히 입력해 주세요.";
  }

  return undefined;
}

/** 관리자 메일 템플릿의 callback 변수에 넣을 문자열을 만든다. */
export function formatContactCallback(
  method: ContactMethod,
  callback: string,
): string {
  // 관리자가 메일만 보고 연락 수단을 구분할 수 있도록 수단 이름을 앞에 붙인다.
  return callback ? `${CONTACT_METHOD_LABELS[method]}: ${callback}` : "미입력";
}
