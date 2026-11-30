"use client";

import styles from "./ContactForm.module.css";
import { useContactForm } from "./useContactForm";

/** 문의 제목과 내용을 입력해 전송하는 폼을 렌더링한다. */
export function ContactForm() {
  const {
    title,
    content,
    contactMethod,
    callback,
    contactMethodOptions,
    callbackInputProps,
    callbackMaxLength,
    fieldErrors,
    toast,
    isSubmitting,
    isSubmitDisabled,
    handleClose,
    handleTitleChange,
    handleContentChange,
    handleContactMethodChange,
    handleCallbackChange,
    handleSubmit,
  } = useContactForm();

  return (
    <main className={styles.page}>
      <section className={styles.panel} aria-labelledby="contact-title">
        <header className={styles.header}>
          <button
            type="button"
            className={styles.closeButton}
            onClick={handleClose}
            aria-label="문의 작성 닫기"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
          <div className={styles.heading}>
            <span>CONTACT</span>
            <h1 id="contact-title">문의하기</h1>
          </div>
          <button
            type="submit"
            form="contact-form"
            className={styles.submitButton}
            disabled={isSubmitDisabled}
          >
            {isSubmitting ? "전송 중" : "보내기"}
          </button>
        </header>

        <div className={styles.intro}>
          <p>GreenGreen을 사용하며 발견한 문제나 의견을 남겨주세요.</p>
          <span>보내주신 내용은 서비스 개선을 위해 확인합니다.</span>
        </div>

        <form
          id="contact-form"
          className={styles.form}
          onSubmit={handleSubmit}
          noValidate
        >
          <label className={styles.field}>
            <span className={styles.label}>제목</span>
            <input
              type="text"
              value={title}
              onChange={handleTitleChange}
              placeholder="문의 제목을 입력해 주세요"
              autoComplete="off"
              maxLength={100}
              aria-invalid={Boolean(fieldErrors.title)}
              aria-describedby={fieldErrors.title ? "contact-title-error" : undefined}
            />
            {fieldErrors.title && (
              <span id="contact-title-error" className={styles.fieldError}>
                {fieldErrors.title}
              </span>
            )}
          </label>

          <div className={styles.field}>
            <span id="contact-callback-label" className={styles.label}>
              답변 받을 연락처 <span className={styles.optional}>(선택)</span>
            </span>
            <div className={styles.callbackRow}>
              <select
                value={contactMethod}
                onChange={handleContactMethodChange}
                aria-label="연락 방법"
              >
                {contactMethodOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <input
                {...callbackInputProps}
                value={callback}
                onChange={handleCallbackChange}
                maxLength={callbackMaxLength}
                aria-labelledby="contact-callback-label"
                aria-invalid={Boolean(fieldErrors.callback)}
                aria-describedby={
                  fieldErrors.callback ? "contact-callback-error" : undefined
                }
              />
            </div>
            {fieldErrors.callback && (
              <span id="contact-callback-error" className={styles.fieldError}>
                {fieldErrors.callback}
              </span>
            )}
          </div>

          <label className={`${styles.field} ${styles.contentField}`}>
            <span className={styles.label}>내용</span>
            <textarea
              value={content}
              onChange={handleContentChange}
              placeholder="문의 내용을 자세히 입력해 주세요"
              maxLength={2000}
              aria-invalid={Boolean(fieldErrors.message)}
              aria-describedby={
                fieldErrors.message ? "contact-message-error" : undefined
              }
            />
            {fieldErrors.message && (
              <span id="contact-message-error" className={styles.fieldError}>
                {fieldErrors.message}
              </span>
            )}
          </label>
        </form>

        <p className={styles.notice}>
          답변이 필요하면 연락처를 남겨주세요. 남겨주신 연락처는 문의 답변에만 사용합니다.
        </p>
      </section>

      <div className={styles.toastRegion} aria-live="polite" aria-atomic="true">
        {toast && (
          <p
            className={`${styles.toast} ${
              toast.type === "success" ? styles.toastSuccess : styles.toastError
            }`}
            role={toast.type === "error" ? "alert" : "status"}
          >
            <span className={styles.toastIcon} aria-hidden="true">
              {toast.type === "success" ? (
                <svg viewBox="0 0 24 24">
                  <path d="m6.5 12.5 3.5 3.5 7.5-8" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24">
                  <path d="M12 7v6.5M12 17v.01" />
                </svg>
              )}
            </span>
            <span className={styles.toastMessage}>{toast.message}</span>
          </p>
        )}
      </div>
    </main>
  );
}
