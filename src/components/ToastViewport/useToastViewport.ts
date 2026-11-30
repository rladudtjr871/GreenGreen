"use client";

import { useCurrentToast } from "@/hooks/useToast";

/** 앱 전체에서 공유하는 알림 상태를 화면 표시용으로 제공한다. */
export function useToastViewport() {
  const toast = useCurrentToast();

  return { toast };
}
