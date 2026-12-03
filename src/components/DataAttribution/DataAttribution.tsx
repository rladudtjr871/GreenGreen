import Link from "next/link";

import styles from "./DataAttribution.module.css";
import { useDataAttribution } from "./useDataAttribution";

/** 지도 위에 데이터 저작자와 비공식 서비스 여부를 상시 표시한다. */
export function DataAttribution() {
  const { label } = useDataAttribution();

  return (
    <Link
      className={styles.attribution}
      href="/terms"
      aria-label={`${label}. 이용 안내 및 데이터 출처 자세히 보기`}
    >
      {label}
      <span className={styles.more} aria-hidden="true">
        자세히
      </span>
    </Link>
  );
}
