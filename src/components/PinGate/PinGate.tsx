"use client";

import styles from "./PinGate.module.css";
import { usePinGate } from "./usePinGate";

type PinGateProps = {
  /** 서버에서 섞어 넘긴 첫 키패드 숫자 배치(0~9 열 개)다. */
  initialDigits: string[];
};

/** 카드 비밀번호 입력창처럼 화면 전체를 덮는 숫자 키패드 잠금 화면을 렌더링한다. */
export function PinGate({ initialDigits }: PinGateProps) {
  const {
    digits,
    filledFlags,
    filledCount,
    pinLength,
    isLocked,
    isVerifying,
    errorMessage,
    errorCount,
    handleDigit,
    handleBackspace,
    handleShuffle,
  } = usePinGate(initialDigits);

  // 앞 9개는 위 세 줄에, 마지막 1개는 맨 아래 줄 가운데에 놓는다.
  const gridDigits = digits.slice(0, 9);
  const lastDigit = digits[9];

  return (
    <main className={styles.screen}>
      <section className={styles.header}>
        <span className={styles.badge}>GreenGreen</span>
        <h1 className={styles.title}>비밀번호 입력</h1>
        <p className={styles.description}>
          비밀번호 {pinLength}자리를 입력해 주세요.
        </p>

        {/* 오류가 날 때마다 key를 바꿔 흔들림 애니메이션을 처음부터 다시 재생한다. */}
        <div
          key={errorCount}
          className={errorCount > 0 ? `${styles.dots} ${styles.shake}` : styles.dots}
          role="status"
          aria-label={`${pinLength}자리 중 ${filledCount}자리 입력됨`}
        >
          {filledFlags.map((isFilled, index) => (
            <span
              key={index}
              className={isFilled ? `${styles.dot} ${styles.dotFilled}` : styles.dot}
            />
          ))}
        </div>

        <p className={styles.message} aria-live="assertive">
          {isVerifying ? "확인 중입니다." : errorMessage}
        </p>
      </section>

      <section className={styles.keypad} aria-label="비밀번호 키패드">
        {gridDigits.map((digit) => (
          <button
            key={digit}
            type="button"
            className={styles.key}
            onClick={() => handleDigit(digit)}
            disabled={isLocked}
          >
            {digit}
          </button>
        ))}

        <button
          type="button"
          className={`${styles.key} ${styles.actionKey}`}
          onClick={handleShuffle}
          disabled={isLocked}
        >
          재배열
        </button>
        <button
          type="button"
          className={styles.key}
          onClick={() => handleDigit(lastDigit)}
          disabled={isLocked}
        >
          {lastDigit}
        </button>
        <button
          type="button"
          className={`${styles.key} ${styles.actionKey}`}
          onClick={handleBackspace}
          disabled={isLocked}
          aria-label="한 자리 지우기"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6-7 6-7Z" />
            <path d="m12 9.5 5 5m0-5-5 5" />
          </svg>
        </button>
      </section>
    </main>
  );
}
