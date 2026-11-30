"use client";

import styles from "./ToastViewport.module.css";
import { useToastViewport } from "./useToastViewport";

/** 모든 화면 위에 공용 알림을 띄운다. */
export function ToastViewport() {
  const { toast } = useToastViewport();

  return (
    <div className={styles.viewport} aria-live="polite" aria-atomic="true">
      {toast && (
        <p
          key={toast.id}
          className={`${styles.toast} ${
            toast.type === "success" ? styles.toastSuccess : styles.toastError
          }`}
          role={toast.type === "error" ? "alert" : "status"}
        >
          <span className={styles.icon} aria-hidden="true">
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
          <span className={styles.message}>{toast.message}</span>
        </p>
      )}
    </div>
  );
}
