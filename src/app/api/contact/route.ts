import { NextResponse } from "next/server";

import { guardApiRequest } from "@/services/security/apiGuard";
import {
  isContactMethod,
  validateContactCallback,
} from "@/services/contact/contactCallback";
import {
  EmailServiceError,
  sendContactEmail,
} from "@/services/email/email.service";
import {
  CONTACT_CALLBACK_ENABLED,
  CONTACT_MESSAGE_MAX_LENGTH,
  CONTACT_TITLE_MAX_LENGTH,
  type ContactFieldErrors,
  type ContactRequest,
} from "@/types/contact";

/** 값이 배열이 아닌 일반 객체인지 확인한다. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** 문의 요청 본문을 검증하고 정제된 데이터와 필드별 오류를 반환한다. */
function validateContactRequest(value: unknown): {
  data: ContactRequest | null;
  errors: ContactFieldErrors;
} {
  const errors: ContactFieldErrors = {};

  // 1. 요청 본문을 신뢰하지 않고 문자열 필드인지 확인한 뒤 공백을 정리한다.
  // 클라이언트 검사를 우회한 요청도 외부 메일 서비스로 전달되지 않게 하기 위함이다.
  const title = isRecord(value) && typeof value.title === "string"
    ? value.title.trim()
    : "";
  const message = isRecord(value) && typeof value.message === "string"
    ? value.message.trim()
    : "";
  // 연락처 기능이 꺼져 있으면 요청에 값이 있어도 버린다.
  // 화면에서 숨겨도 API를 직접 호출하면 보낼 수 있으므로, 개인정보를 받지 않도록 서버에서 한 번 더 막는다.
  const callback =
    CONTACT_CALLBACK_ENABLED && isRecord(value) && typeof value.callback === "string"
      ? value.callback.trim()
      : "";
  const contactMethod = isRecord(value) ? value.contactMethod : undefined;

  // 2. 필수 입력과 길이 제한을 서버에서 다시 검사한다.
  if (!title) {
    errors.title = "문의 제목을 입력해 주세요.";
  } else if (title.length > CONTACT_TITLE_MAX_LENGTH) {
    errors.title = `문의 제목은 ${CONTACT_TITLE_MAX_LENGTH}자 이하로 입력해 주세요.`;
  }

  if (!message) {
    errors.message = "문의 내용을 입력해 주세요.";
  } else if (message.length > CONTACT_MESSAGE_MAX_LENGTH) {
    errors.message = `문의 내용은 ${CONTACT_MESSAGE_MAX_LENGTH}자 이하로 입력해 주세요.`;
  }

  // 3. 연락 수단은 정해진 값만 허용하고, 연락처는 선택한 수단의 형식으로 다시 검사한다.
  // 검증되지 않은 값이 관리자 메일 템플릿에 들어가지 않게 하기 위함이다.
  if (!isContactMethod(contactMethod)) {
    errors.contactMethod = "연락 방법을 선택해 주세요.";
  } else {
    const callbackError = validateContactCallback(contactMethod, callback);

    if (callbackError) {
      errors.callback = callbackError;
    }
  }

  // 4. 오류가 하나라도 있으면 정제된 데이터를 만들지 않아 전송 경로를 차단한다.
  if (Object.keys(errors).length > 0 || !isContactMethod(contactMethod)) {
    return { data: null, errors };
  }

  return { data: { title, message, contactMethod, callback }, errors };
}

/** 검증된 문의를 고정 템플릿 메일로 전송한다. */
export async function POST(request: Request) {
  // 1. 출처와 익명 토큰을 확인한다.
  // 서비스 페이지를 거치지 않고 API만 직접 호출하는 요청을 걸러내기 위함이다.
  const guardResponse = await guardApiRequest(request);

  if (guardResponse) {
    return guardResponse;
  }

  let body: unknown;

  // 2. JSON이 아닌 요청은 잘못된 입력으로 즉시 반환한다.
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "올바른 문의 내용을 입력해 주세요." },
      { status: 400 },
    );
  }

  // 3. 서버 검증을 통과한 문의만 EmailJS로 전송한다.
  const { data, errors } = validateContactRequest(body);

  if (!data) {
    return NextResponse.json(
      { message: "입력한 문의 내용을 확인해 주세요.", errors },
      { status: 400 },
    );
  }

  try {
    // 4. 수신 주소가 고정된 EmailJS 템플릿으로 제목, 내용, 답변 연락처만 전달한다.
    const requestUrl = new URL(request.url);
    const browserOrigin = request.headers.get("origin");
    const origin = browserOrigin === requestUrl.origin
      ? browserOrigin
      : requestUrl.origin;

    await sendContactEmail(data, origin);
    return NextResponse.json({ message: "문의가 전송되었습니다." });
  } catch (error) {
    const message =
      error instanceof EmailServiceError
        ? error.message
        : "문의를 전송하지 못했습니다. 잠시 후 다시 시도해 주세요.";

    const status = error instanceof EmailServiceError ? error.statusCode : 502;

    if (!(error instanceof EmailServiceError)) {
      console.error("Unexpected contact email error.", error);
    }

    return NextResponse.json({ message }, { status });
  }
}
