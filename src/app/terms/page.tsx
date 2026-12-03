import type { Metadata } from "next";

import { TermsContent } from "@/components/TermsContent/TermsContent";

export const metadata: Metadata = {
  title: "이용 안내 및 데이터 출처 | GreenGreen",
  description: "GreenGreen이 이용하는 공공데이터의 출처와 서비스 이용 시 유의사항입니다.",
};

/** 이용 안내와 데이터 출처 페이지를 렌더링한다. */
export default function TermsPage() {
  return <TermsContent />;
}
