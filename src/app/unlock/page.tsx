import type { Metadata } from "next";

import { PinGate } from "@/components/PinGate/PinGate";
import { createShuffledDigits } from "@/services/security/pinKeypad";

export const metadata: Metadata = {
  title: "비밀번호 입력 | GreenGreen",
  // 잠금 화면이 검색 결과에 노출되지 않게 한다.
  robots: { index: false, follow: false },
};

// 요청마다 키패드 숫자 배치를 새로 섞기 위해 정적 페이지로 미리 만들지 않는다.
export const dynamic = "force-dynamic";

/** 잠금 해제 비밀번호를 입력받는 전체 화면 키패드를 렌더링한다. */
export default function UnlockPage() {
  // 숫자 배치를 서버에서 섞어 넘긴다.
  // 브라우저에서 처음 섞으면 서버 렌더링 결과와 달라 hydration 오류가 나기 때문이다.
  return <PinGate initialDigits={createShuffledDigits()} />;
}
