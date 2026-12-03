"use client";

import {
  TDATA_AUTHOR,
  TDATA_PLATFORM_NAME,
  TDATA_PLATFORM_URL,
  TDATA_WORKS,
} from "@/constants/dataSource";

import styles from "./TermsContent.module.css";
import { useTermsContent } from "./useTermsContent";

/** 비공식 서비스 고지, 데이터 저작자 표시, 이용 유의사항을 렌더링한다. */
export function TermsContent() {
  const { handleClose } = useTermsContent();

  return (
    <main className={styles.page}>
      <section className={styles.panel} aria-labelledby="terms-title">
        <header className={styles.header}>
          <button
            type="button"
            className={styles.closeButton}
            onClick={handleClose}
            aria-label="이용 안내 닫기"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
          <div>
            <span>TERMS &amp; DATA</span>
            <h1 id="terms-title">이용 안내 및 데이터 출처</h1>
          </div>
          <span className={styles.headerSpacer} aria-hidden="true" />
        </header>

        <div className={styles.content}>
          <section className={styles.notice} aria-labelledby="terms-unofficial">
            <h2 id="terms-unofficial">비공식 서비스 안내</h2>
            <p>
              GreenGreen은 {TDATA_AUTHOR}가 {TDATA_PLATFORM_NAME}에서 제공하는
              공공데이터를 이용한 개인 개발 서비스입니다.
            </p>
            <p>
              <strong>
                본 서비스는 {TDATA_AUTHOR} 및 {TDATA_PLATFORM_NAME}와 무관하며,
                공식 서비스가 아닙니다.
              </strong>
            </p>
          </section>

          <section className={styles.section} aria-labelledby="terms-source">
            <h2 id="terms-source">데이터 출처</h2>
            <dl className={styles.sourceList}>
              <div>
                <dt>저작자</dt>
                <dd>{TDATA_AUTHOR}</dd>
              </div>
              <div>
                <dt>저작물</dt>
                <dd>
                  <ul className={styles.workList}>
                    {TDATA_WORKS.map((work) => (
                      <li key={work.title}>
                        <strong>「{work.title}」</strong>
                        <span>{work.usage}</span>
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
              <div>
                <dt>출처</dt>
                <dd>
                  <a
                    href={TDATA_PLATFORM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {TDATA_PLATFORM_NAME}
                  </a>
                </dd>
              </div>
            </dl>
            <p className={styles.note}>
              원본 데이터는 지도 표시를 위해 형식과 표현을 변환하여 제공합니다.
            </p>
          </section>

          <section className={styles.section} aria-labelledby="terms-signal">
            <h2 id="terms-signal">실시간 신호정보 이용 시 유의사항</h2>
            <ul className={styles.bulletList}>
              <li>
                제공되는 신호정보는 통신상태에 따라 실제 신호와 차이가 발생할 수
                있습니다.
              </li>
              <li>
                <strong>횡단 시 반드시 실제 신호등을 확인하세요.</strong>
              </li>
              <li>
                신호정보 갱신이 지연되면 현재 신호로 표시하지 않고 지연 안내를
                표시합니다.
              </li>
              <li>
                신호정보는 참고용이며, 정확성과 실시간성을 보장하지 않습니다.
              </li>
            </ul>
          </section>

          <section className={styles.section} aria-labelledby="terms-facility">
            <h2 id="terms-facility">생활 편의시설 정보</h2>
            <p>
              휴지통과 공중화장실 정보는 공공데이터의 등록 시점에 따라 실제 위치,
              운영시간, 시설 상태가 다를 수 있습니다.
            </p>
          </section>

          <section className={styles.section} aria-labelledby="terms-location">
            <h2 id="terms-location">위치정보 처리</h2>
            <p>
              현재 위치는 이용자가 위치 버튼을 누를 때만 브라우저에서 확인합니다.
              위치 좌표 자체는 전송하지 않지만, 주변 정보 조회를 위해 지도 화면
              범위가 GreenGreen 서버와 지도 제공자(NAVER)에 전송될 수 있습니다.
            </p>
          </section>

          <section className={styles.section} aria-labelledby="terms-change">
            <h2 id="terms-change">서비스 변경 및 중단</h2>
            <p>
              데이터 제공기관의 정책 변경이나 API 장애 등으로 일부 기능이 예고
              없이 변경되거나 중단될 수 있습니다.
            </p>
          </section>

          <section className={styles.section} aria-labelledby="terms-liability">
            <h2 id="terms-liability">책임의 한계</h2>
            <ul className={styles.bulletList}>
              <li>
                본 서비스는 공공데이터를 가공해 참고용으로 제공하며, 원본 데이터의
                오류·지연·누락이나 통신 장애로 인해 실제와 다른 정보가 표시될 수
                있습니다.
              </li>
              <li>
                운영자의 고의 또는 중대한 과실이 없는 한, 표시된 정보만을 근거로
                한 판단으로 발생한 손해에 대해서는 책임을 지지 않습니다.
              </li>
              <li>
                <strong>
                  신호등이 있는 횡단보도에서는 앱 화면이 아닌 실제 신호를 기준으로
                  보행해 주세요.
                </strong>
              </li>
            </ul>
          </section>
        </div>
      </section>
    </main>
  );
}
