"use client";

import { useCallback, useEffect, useState } from "react";

import { SITE_ACCESS_PIN_LENGTH } from "@/constants/siteAccess";
import { toUserErrorMessage, unlockSite } from "@/services/greenGreenApi";
import { createShuffledDigits } from "@/services/security/pinKeypad";

/** 잠금 화면의 진행 상태다. */
type PinGateStatus = "input" | "verifying" | "unlocked";

/** 비밀번호 입력, 서버 확인, 키패드 재배열 상태를 관리한다. */
export function usePinGate(initialDigits: string[]) {
  const [pin, setPin] = useState("");
  const [digits, setDigits] = useState(initialDigits);
  const [status, setStatus] = useState<PinGateStatus>("input");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // 같은 오류가 반복돼도 흔들림 애니메이션이 다시 재생되도록 바꿔 끼우는 key 값이다.
  const [errorCount, setErrorCount] = useState(0);

  const isLocked = status !== "input";

  /** 완성된 비밀번호를 서버에 보내 확인하고 결과에 따라 화면을 바꾼다. */
  const submitPin = useCallback(async (value: string) => {
    setStatus("verifying");

    try {
      // 1. 서버가 비밀번호를 확인하고 세션 쿠키를 심는다.
      await unlockSite(value);

      // 2. 성공하면 같은 주소를 다시 불러온다.
      // proxy가 새 쿠키를 확인하고 잠금 화면 대신 원래 페이지를 보여준다.
      setStatus("unlocked");
      window.location.reload();
    } catch (error) {
      // 3. 실패하면 입력을 비우고 숫자 배치를 다시 섞는다.
      // 같은 배치로 다시 누르면 손가락 위치만으로 비밀번호를 추측하기 쉬워지기 때문이다.
      setErrorMessage(toUserErrorMessage(error));
      setErrorCount((count) => count + 1);
      setPin("");
      setDigits(createShuffledDigits());
      setStatus("input");
    }
  }, []);

  /** 숫자 하나를 입력하고 자릿수가 다 차면 바로 확인을 요청한다. */
  const handleDigit = useCallback(
    (digit: string) => {
      if (isLocked || pin.length >= SITE_ACCESS_PIN_LENGTH) {
        return;
      }

      // 1. 새로 입력을 시작하면 이전 오류 안내를 지운다.
      setErrorMessage(null);

      // 2. 카드 비밀번호 입력처럼 확인 버튼 없이 마지막 자리에서 바로 제출한다.
      const nextPin = `${pin}${digit}`;
      setPin(nextPin);

      if (nextPin.length === SITE_ACCESS_PIN_LENGTH) {
        void submitPin(nextPin);
      }
    },
    [isLocked, pin, submitPin],
  );

  /** 마지막으로 입력한 숫자 하나를 지운다. */
  const handleBackspace = useCallback(() => {
    if (isLocked) {
      return;
    }

    setPin((current) => current.slice(0, -1));
  }, [isLocked]);

  /** 키패드 숫자 배치를 다시 섞는다. */
  const handleShuffle = useCallback(() => {
    if (isLocked) {
      return;
    }

    setDigits(createShuffledDigits());
  }, [isLocked]);

  useEffect(() => {
    /** 데스크톱에서는 실제 키보드의 숫자와 Backspace로도 입력할 수 있게 한다. */
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      if (/^\d$/.test(event.key)) {
        event.preventDefault();
        handleDigit(event.key);
      } else if (event.key === "Backspace") {
        event.preventDefault();
        handleBackspace();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleDigit, handleBackspace]);

  // 입력한 자리만 채워진 점으로 보여주고 숫자 자체는 화면에 남기지 않는다.
  const filledFlags = Array.from(
    { length: SITE_ACCESS_PIN_LENGTH },
    (_, index) => index < pin.length,
  );

  return {
    digits,
    filledFlags,
    filledCount: pin.length,
    pinLength: SITE_ACCESS_PIN_LENGTH,
    isLocked,
    isVerifying: status === "verifying",
    errorMessage,
    errorCount,
    handleDigit,
    handleBackspace,
    handleShuffle,
  };
}
