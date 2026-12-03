"use client";

import { useRouter } from "next/navigation";

/** 이용 안내 페이지의 닫기 동작을 관리한다. */
export function useTermsContent() {
  const router = useRouter();

  /** 이전 화면이 서비스 내부면 뒤로 가고 아니면 지도 화면으로 이동한다. */
  const handleClose = () => {
    // 1. 지도에서 출처 링크로 들어왔다면 뒤로가기로 이전 지도 상태를 그대로 복원한다.
    // 새로 이동하면 지도 중심과 선택한 탭이 초기화되기 때문이다.
    if (document.referrer) {
      const referrer = new URL(document.referrer);

      if (referrer.origin === window.location.origin) {
        router.back();
        return;
      }
    }

    // 2. 주소를 직접 연 경우에는 외부 페이지로 나가지 않도록 GreenGreen 홈으로 이동한다.
    router.replace("/");
  };

  return { handleClose };
}
