"use client";

import { useSyncExternalStore } from "react";

/** 알림을 화면에 보여주는 시간(ms)이다. */
const TOAST_DURATION_MS = 1_500;

export type ToastType = "success" | "error";

/** 화면 맨 위에 잠시 보여주는 알림이다. */
export type Toast = {
  /** 같은 문구가 연속으로 떠도 새 알림으로 다시 그리기 위한 식별자다. */
  id: number;
  type: ToastType;
  message: string;
};

// 알림 상태를 특정 화면 컴포넌트가 아닌 모듈에 둔다.
// 알림을 띄운 화면이 닫히고 다른 화면으로 바뀌어도 알림과 타이머가 그대로 유지되게 하기 위함이다.
let currentToast: Toast | null = null;
let hideTimer: ReturnType<typeof setTimeout> | null = null;
let nextToastId = 0;
const listeners = new Set<() => void>();

/** 알림 상태가 바뀌었음을 구독 중인 컴포넌트에 알린다. */
function emitChange() {
  listeners.forEach((listener) => listener());
}

/** 알림 상태 변경을 구독하고 구독 해제 함수를 반환한다. */
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 현재 알림을 반환한다. */
function getSnapshot() {
  return currentToast;
}

/** 서버 렌더링에서는 알림이 없는 상태로 그린다. */
function getServerSnapshot() {
  return null;
}

/** 알림을 화면 맨 위에 띄우고 정해진 시간이 지나면 자동으로 지운다. */
export function showToast(type: ToastType, message: string) {
  // 1. 이전 알림의 타이머를 지운다.
  // 알림이 연속으로 뜰 때 앞 알림의 타이머가 새 알림을 일찍 지우지 않게 하기 위함이다.
  if (hideTimer !== null) {
    clearTimeout(hideTimer);
  }

  // 2. 새 알림으로 교체하고 구독 중인 화면에 알린다.
  nextToastId += 1;
  currentToast = { id: nextToastId, type, message };
  emitChange();

  // 3. 정해진 시간 뒤 알림을 지운다.
  hideTimer = setTimeout(() => {
    hideTimer = null;
    currentToast = null;
    emitChange();
  }, TOAST_DURATION_MS);
}

/** 현재 화면에 보여줄 알림을 구독한다. */
export function useCurrentToast() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
