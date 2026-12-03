"use client";

import type { ChangeEvent, FormEvent } from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  CONTACT_METHOD_LABELS,
  isContactMethod,
  validateContactCallback,
} from "@/services/contact/contactCallback";
import { showToast } from "@/hooks/useToast";
import { sendContactInquiry } from "@/services/greenGreenApi";
import {
  CONTACT_CALLBACK_ENABLED,
  CONTACT_CALLBACK_MAX_LENGTH,
  CONTACT_MESSAGE_MAX_LENGTH,
  CONTACT_METHODS,
  CONTACT_TITLE_MAX_LENGTH,
  type ContactFieldErrors,
  type ContactMethod,
} from "@/types/contact";

/** 연락 수단별 입력칸 속성이다. 모바일 키보드와 자동완성을 수단에 맞추기 위해 사용한다. */
const CALLBACK_INPUT_PROPS: Record<
  ContactMethod,
  { type: "tel" | "email"; inputMode: "tel" | "email"; autoComplete: string; placeholder: string }
> = {
  phone: {
    type: "tel",
    inputMode: "tel",
    autoComplete: "tel",
    placeholder: "예: 010-1234-5678",
  },
  email: {
    type: "email",
    inputMode: "email",
    autoComplete: "email",
    placeholder: "예: name@example.com",
  },
};

/** 문의 등록 성공 시 보여주는 알림 문구다. */
const SUBMIT_SUCCESS_MESSAGE = "등록에 성공했습니다.";

/** 문의 등록 실패 시 보여주는 알림 문구다. 실패 원인과 관계없이 같은 문구를 사용한다. */
// 알림 폭이 좁아 문장이 어색하게 끊기지 않도록 두 문장 사이에서 줄을 바꾼다.
const SUBMIT_FAILURE_MESSAGE = "등록에 실패했습니다.\n잠시 후 다시 시도해 주세요.";

/** 문의 화면 상단에 표시하는 개인정보 이용 안내 문구다. 연락처 기능 사용 여부에 따라 달라진다. */
const INTRO_NOTICE = CONTACT_CALLBACK_ENABLED
  ? "보내주신 내용은 서비스 개선과 문의 답변에만 사용합니다. 문의 내용에는 개인정보를 가급적 입력하지 마세요."
  : "보내주신 내용은 서비스 개선 목적으로만 사용합니다. 연락처 등 개인정보는 입력하지 마세요.";

/** 문의 화면 하단에 표시하는 답변 안내 문구다. 연락처 기능 사용 여부에 따라 달라진다. */
const FOOTER_NOTICE = CONTACT_CALLBACK_ENABLED
  ? "답변이 필요하면 연락처를 남겨주세요. 남겨주신 연락처는 문의 답변에만 사용합니다."
  : "보내주신 문의는 확인 후 서비스 개선에 반영하며 별도 답변은 제공되지 않습니다.";

/** 셀렉트 박스에 표시할 연락 수단 목록이다. */
const CONTACT_METHOD_OPTIONS = CONTACT_METHODS.map((method) => ({
  value: method,
  label: CONTACT_METHOD_LABELS[method],
}));

/** 문의 제목과 내용의 필수 입력과 길이 제한을 검사한다. */
function validateContactForm(
  title: string,
  message: string,
  contactMethod: ContactMethod,
  callback: string,
): ContactFieldErrors {
  const errors: ContactFieldErrors = {};

  // 1. 공백만 입력한 값은 실제 문의 내용으로 볼 수 없으므로 필수 오류로 처리한다.
  if (!title.trim()) {
    errors.title = "문의 제목을 입력해 주세요.";
  } else if (title.trim().length > CONTACT_TITLE_MAX_LENGTH) {
    errors.title = `문의 제목은 ${CONTACT_TITLE_MAX_LENGTH}자 이하로 입력해 주세요.`;
  }

  // 2. 지나치게 긴 본문은 실수로 붙여 넣은 입력과 외부 API 제한 문제를 예방하기 위해 차단한다.
  if (!message.trim()) {
    errors.message = "문의 내용을 입력해 주세요.";
  } else if (message.trim().length > CONTACT_MESSAGE_MAX_LENGTH) {
    errors.message = `문의 내용은 ${CONTACT_MESSAGE_MAX_LENGTH}자 이하로 입력해 주세요.`;
  }

  // 3. 답변 연락처는 선택 입력이지만, 입력했다면 고른 수단의 형식과 맞는지 확인한다.
  // 서버와 같은 검사 함수를 사용해 두 곳의 판단 기준이 어긋나지 않게 한다.
  const callbackError = validateContactCallback(contactMethod, callback.trim());

  if (callbackError) {
    errors.callback = callbackError;
  }

  return errors;
}

/** 문의 폼의 입력 상태, 검증, 전송, 닫기 동작을 관리한다. */
export function useContactForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [contactMethod, setContactMethod] = useState<ContactMethod>("phone");
  const [callback, setCallback] = useState("");
  const [fieldErrors, setFieldErrors] = useState<ContactFieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  // 성공 후 화면이 닫히기 전까지 다시 보내지 못하게 막는 상태다.
  const [isClosing, setIsClosing] = useState(false);

  /** 이전 화면이 서비스 내부면 뒤로 가고 아니면 지도 화면으로 이동한다. */
  const handleClose = () => {
    // 1. 같은 서비스 안에서 문의 화면으로 들어왔다면 원래 보던 지도 상태로 돌아간다.
    // 브라우저 뒤로가기를 우선해야 사용자가 보고 있던 지도 흐름을 자연스럽게 이어갈 수 있다.
    if (document.referrer) {
      const referrer = new URL(document.referrer);

      if (referrer.origin === window.location.origin) {
        router.back();
        return;
      }
    }

    // 2. 주소를 직접 열었거나 외부에서 들어온 경우에는 서비스 밖으로 나가지 않도록 홈으로 이동한다.
    router.replace("/");
  };

  /** 제목 입력값을 저장하고 제목 오류를 지운다. */
  const handleTitleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setTitle(event.target.value);
    setFieldErrors((current) => ({ ...current, title: undefined }));
  };

  /** 내용 입력값을 저장하고 내용 오류를 지운다. */
  const handleContentChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setContent(event.target.value);
    setFieldErrors((current) => ({ ...current, message: undefined }));
  };

  /** 선택한 연락 수단을 저장하고 연락처 오류를 지운다. */
  const handleContactMethodChange = (event: ChangeEvent<HTMLSelectElement>) => {
    // 허용된 수단만 상태에 반영해 select 값이 조작돼도 잘못된 값이 쓰이지 않게 한다.
    if (isContactMethod(event.target.value)) {
      setContactMethod(event.target.value);
      setFieldErrors((current) => ({ ...current, callback: undefined }));
    }
  };

  /** 연락처 입력값을 저장하고 연락처 오류를 지운다. */
  const handleCallbackChange = (event: ChangeEvent<HTMLInputElement>) => {
    setCallback(event.target.value);
    setFieldErrors((current) => ({ ...current, callback: undefined }));
  };

  /** 입력을 검증한 뒤 문의를 전송하고 결과 메시지를 표시한다. */
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    // 1. 현재 입력을 먼저 검사하여 잘못된 문의가 네트워크 요청으로 이어지지 않게 한다.
    const errors = validateContactForm(title, content, contactMethod, callback);
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      showToast("error", "입력한 문의 내용을 확인해 주세요.");
      return;
    }

    // 2. 전송 중에는 버튼을 잠가 EmailJS에 같은 문의가 중복 등록되지 않게 한다.
    setIsSubmitting(true);

    try {
      // 3. 앞뒤 공백을 제거한 값만 서버에 전달한다.
      await sendContactInquiry({
        title: title.trim(),
        message: content.trim(),
        contactMethod,
        // 연락처 기능이 꺼져 있으면 입력 상태와 무관하게 빈 값만 보낸다.
        callback: CONTACT_CALLBACK_ENABLED ? callback.trim() : "",
      });

      // 4. 성공하면 공용 알림을 띄우고 곧바로 문의 화면을 닫는다.
      // 알림은 앱 맨 위에 떠 있으므로 화면이 지도로 바뀌어도 정해진 시간 동안 유지된다.
      // 화면이 바뀌기 전까지 보내기 버튼을 잠가 같은 문의가 다시 전송되지 않게 한다.
      setFieldErrors({});
      setIsClosing(true);
      showToast("success", SUBMIT_SUCCESS_MESSAGE);
      handleClose();
    } catch {
      // 5. 실패하면 입력 내용을 그대로 두고 현재 화면에서 다시 시도할 수 있게 한다.
      showToast("error", SUBMIT_FAILURE_MESSAGE);
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    title,
    content,
    contactMethod,
    callback,
    isCallbackEnabled: CONTACT_CALLBACK_ENABLED,
    introNotice: INTRO_NOTICE,
    footerNotice: FOOTER_NOTICE,
    contactMethodOptions: CONTACT_METHOD_OPTIONS,
    callbackInputProps: CALLBACK_INPUT_PROPS[contactMethod],
    callbackMaxLength: CONTACT_CALLBACK_MAX_LENGTH,
    fieldErrors,
    isSubmitting,
    isSubmitDisabled: isSubmitting || isClosing,
    handleClose,
    handleTitleChange,
    handleContentChange,
    handleContactMethodChange,
    handleCallbackChange,
    handleSubmit,
  };
}
