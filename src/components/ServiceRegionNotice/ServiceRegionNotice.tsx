"use client";

import styles from "./ServiceRegionNotice.module.css";
import { useServiceRegionNotice } from "./useServiceRegionNotice";

/** 해외에서 접속하면 서비스 이용 불가 안내를 지도 위에 띄운다. */
export function ServiceRegionNotice() {
  const { isUnavailable } = useServiceRegionNotice();

  if (!isUnavailable) {
    return null;
  }

  return (
    <div className={styles.backdrop}>
      <section className={styles.card} role="alertdialog" aria-labelledby="service-region-title">
        <span className={styles.icon} aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18M12 3c2.5 2.7 3.6 5.7 3.6 9s-1.1 6.3-3.6 9c-2.5-2.7-3.6-5.7-3.6-9S9.5 5.7 12 3Z" />
          </svg>
        </span>
        <h2 id="service-region-title" className={styles.title}>
          해외에서는 서비스 이용이 불가합니다.
        </h2>
        <p className={styles.description}>
          GreenGreen은 대한민국에서 접속한 경우에만
          {"\n"}
          신호등, 휴지통, 화장실 정보를 제공합니다.
        </p>
      </section>
    </div>
  );
}
