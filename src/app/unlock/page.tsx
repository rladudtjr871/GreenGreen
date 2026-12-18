import type { Metadata } from "next";

import { PinGate } from "@/components/PinGate/PinGate";

export const metadata: Metadata = {
  title: "비밀번호 입력 | GreenGreen",
  // 잠금 화면이 검색 결과에 노출되지 않게 한다.
  robots: { index: false, follow: false },
};

/** 잠금 해제 비밀번호를 입력받는 전체 화면 키패드를 렌더링한다. */
export default function UnlockPage() {
  return <PinGate />;
}
