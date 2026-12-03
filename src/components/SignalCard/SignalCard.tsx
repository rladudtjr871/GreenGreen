import Link from "next/link";

import { TDATA_AUTHOR, TDATA_PLATFORM_NAME } from "@/constants/dataSource";
import type { Intersection } from "@/types/intersection";
import type { PedestrianSignal } from "@/types/signal";

import styles from "./SignalCard.module.css";
import { useSignalCard } from "./useSignalCard";

type SignalCardProps = {
  /** 상세 카드의 제목과 식별에 사용하는 선택된 교차로다. */
  intersection: Intersection;
  /** 조회된 보행신호이며 최초 응답 전에는 `undefined`다. */
  signal: PedestrianSignal | undefined;
  /** 최초 신호 요청이 진행 중인지 나타낸다. */
  isLoading: boolean;
  /** 기존 데이터를 유지한 채 다음 신호를 동기화 중인지 나타낸다. */
  isRefreshing: boolean;
  /** 신호 요청 실패 시 표시할 사용자용 메시지이며 오류가 없으면 빈 문자열이다. */
  errorMessage: string;
  /** 사용자가 현재 교차로의 최신 신호를 직접 다시 요청하는 콜백이다. */
  onRefresh: () => void;
  /** 사용자가 상세 카드를 닫을 때 선택 상태를 해제하는 콜백이다. */
  onClose: () => void;
  /** 잔여시간 종료 또는 stale 임박 시 최신 신호를 다시 요청하는 콜백이다. */
  onAutoRefresh: () => void;
};

/** 선택한 교차로의 방향별 보행 신호와 안전 안내를 렌더링한다. */
export function SignalCard({
  intersection,
  signal,
  isLoading,
  isRefreshing,
  errorMessage,
  onRefresh,
  onClose,
  onAutoRefresh,
}: SignalCardProps) {
  const {
    skeletonRowKeys,
    directions,
    isStale,
    updatedTime,
    handleRefresh,
    isRefreshCoolingDown,
  } = useSignalCard(
    signal,
    onAutoRefresh,
    onRefresh,
  );

  return (
    <aside className={styles.card} aria-label={`${intersection.name} 신호정보`}>
      <div className={styles.heading}>
        <div>
          <span className={styles.eyebrow}>실시간 보행신호</span>
          <h2>{intersection.name}</h2>
        </div>
        <div className={styles.headingActions}>
          <button
            type="button"
            className={styles.refreshButton}
            onClick={handleRefresh}
            disabled={isLoading || isRefreshing || isRefreshCoolingDown}
            aria-label={
              isRefreshing
                ? "신호정보 새로고침 중"
                : isRefreshCoolingDown
                  ? "신호정보 새로고침 대기 중"
                  : "신호정보 새로고침"
            }
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className={`${styles.refreshIcon} ${
                isRefreshing ? styles.refreshIconRefreshing : ""
              }`}
            >
              <path d="M20 11a8 8 0 1 0-2.34 5.66" />
              <path d="M20 4v7h-7" />
            </svg>
          </button>
          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            aria-label="신호정보 닫기"
          >
            ×
          </button>
        </div>
      </div>

      {isLoading && (
        <div className={styles.skeleton} role="status">
          <span className={styles.visuallyHidden}>신호정보를 불러오고 있습니다.</span>
          <ul className={styles.signalList} aria-hidden="true">
            {skeletonRowKeys.map((key) => (
              <li key={key} className={`${styles.signalItem} ${styles.skeletonItem}`}>
                <span className={`${styles.skeletonBlock} ${styles.skeletonLight}`} />
                <span className={`${styles.skeletonBlock} ${styles.skeletonLabel}`} />
                <span className={`${styles.skeletonBlock} ${styles.skeletonTime}`} />
                <span className={`${styles.skeletonBlock} ${styles.skeletonState}`} />
              </li>
            ))}
          </ul>
          <span
            className={`${styles.skeletonBlock} ${styles.skeletonUpdatedAt}`}
            aria-hidden="true"
          />
        </div>
      )}

      {!isLoading && errorMessage && (
        <p className={styles.errorMessage} role="alert">
          {errorMessage}
        </p>
      )}

      {!isLoading && !errorMessage && signal && (
        <>
          {isStale && (
            <p className={styles.staleMessage} role="status">
              신호정보 갱신이 지연되고 있습니다.
            </p>
          )}

          {directions.length > 0 ? (
            <ul className={styles.signalList}>
              {directions.map((direction) => (
                <li
                  key={direction.direction}
                  className={`${styles.signalItem} ${
                    direction.state === "walk" ? styles.walkSignalItem : ""
                  }`}
                >
                  <span
                    className={`${styles.signalLight} ${styles[direction.state]} ${
                      direction.isBlinking ? styles.blinking : ""
                    }`}
                    aria-hidden="true"
                  />
                  <span
                    className={`${styles.directionLabel} ${
                      direction.state === "walk" ? styles.walkDirection : ""
                    }`}
                  >
                    {direction.label}
                  </span>
                  <span className={styles.remainingTime}>
                    {direction.remainingLabel}
                  </span>
                  <strong>{direction.stateLabel}</strong>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.stateMessage}>
              제공되는 보행신호 방향이 없습니다.
            </p>
          )}

          <p className={styles.updatedAt}>
            {isRefreshing ? "신호 동기화 중 · " : ""}
            {updatedTime} 기준
          </p>
        </>
      )}

      <div className={styles.safetyNotice}>
        <p>
          제공되는 신호정보는 통신상태에 따라 실제 신호와 차이가 발생할 수
          있습니다.
        </p>
        <p>횡단 시 반드시 실제 신호등을 확인하세요.</p>
      </div>

      <p className={styles.dataSource}>
        출처: {TDATA_AUTHOR}, {TDATA_PLATFORM_NAME} · 공식 서비스가 아닙니다.{" "}
        <Link className={styles.dataSourceLink} href="/terms">
          자세히
        </Link>
      </p>
    </aside>
  );
}
