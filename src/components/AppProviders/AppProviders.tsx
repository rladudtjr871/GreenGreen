"use client";

import type { ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";

import { ToastViewport } from "@/components/ToastViewport/ToastViewport";

import styles from "./AppProviders.module.css";
import { useAppProviders } from "./useAppProviders";

type AppProvidersProps = {
  /** React Query 컨텍스트를 제공받을 애플리케이션 하위 UI다. */
  children: ReactNode;
};

/** React Query Provider로 하위 컴포넌트를 감싸고 공용 알림 영역을 함께 둔다. */
export function AppProviders({ children }: AppProvidersProps) {
  const { queryClient } = useAppProviders();

  return (
    <QueryClientProvider client={queryClient}>
      <div className={styles.provider}>{children}</div>
      {/* 화면 전환과 관계없이 알림이 유지되도록 페이지 밖, 앱 최상단에 둔다. */}
      <ToastViewport />
    </QueryClientProvider>
  );
}
