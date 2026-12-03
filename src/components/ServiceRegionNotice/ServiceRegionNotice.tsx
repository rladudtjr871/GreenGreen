"use client";

import styles from "./ServiceRegionNotice.module.css";
import { useServiceRegionNotice } from "./useServiceRegionNotice";

/** 전광판에 흘려보낼 안내 문구다. */
const NOTICE_MESSAGE = "해외에서는 서비스 이용이 불가합니다.";

/** 끊김 없이 흐르도록 한 묶음 안에 문구를 반복하는 횟수다. */
const MESSAGE_REPEAT_KEYS = ["a", "b", "c", "d"];

/** 해외에서 접속하면 지도를 가로지르는 LED 전광판 띠로 서비스 이용 불가를 안내한다. */
export function ServiceRegionNotice() {
  const { isUnavailable } = useServiceRegionNotice();

  if (!isUnavailable) {
    return null;
  }

  return (
    <div className={styles.band} role="status">
      {/* 화면 낭독기에는 반복 없이 한 번만 읽히게 한다. */}
      <p className={styles.srOnly}>{NOTICE_MESSAGE}</p>

      {/* 같은 묶음 두 개를 이어 붙여 절반만큼 이동하면 처음과 같은 화면이 되어 끊김 없이 반복된다. */}
      <div className={styles.track} aria-hidden="true">
        {["first", "second"].map((groupKey) => (
          <div key={groupKey} className={styles.group}>
            {MESSAGE_REPEAT_KEYS.map((itemKey) => (
              <span key={itemKey} className={styles.item}>
                <span className={styles.dot} />
                {NOTICE_MESSAGE}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
