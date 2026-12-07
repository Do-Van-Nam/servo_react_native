import { create } from 'zustand';

import type { ReactNode } from 'react';

/* Global overlay state: toast, dialog and sheet can be opened from anywhere (hooks, handlers,
 * notification callbacks) through the imperative `toast` / `dialog` / `sheet` APIs below. */

export type ToastTone = 'success' | 'error' | 'info';
export interface ToastOptions {
  title: string;
  message?: string;
  tone?: ToastTone;
  durationMs?: number;
  action?: { label: string; onPress: () => void };
}
interface ToastState extends ToastOptions {
  id: number;
}

export interface DialogOptions {
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
}
interface DialogState extends DialogOptions {
  resolve: (confirmed: boolean) => void;
}

export interface SheetOptions {
  title?: string;
  subtitle?: string;
  render: (close: () => void) => ReactNode;
}

interface OverlayStore {
  toast: ToastState | null;
  dialog: DialogState | null;
  sheet: SheetOptions | null;
}

export const useOverlayStore = create<OverlayStore>(() => ({
  toast: null,
  dialog: null,
  sheet: null,
}));

let toastSeq = 0;

export const toast = {
  show(options: ToastOptions): void {
    toastSeq += 1;
    useOverlayStore.setState({ toast: { tone: 'success', ...options, id: toastSeq } });
  },
  success(title: string, message?: string): void {
    toast.show({ title, message, tone: 'success' });
  },
  error(title: string, message?: string): void {
    toast.show({ title, message, tone: 'error' });
  },
  hide(): void {
    useOverlayStore.setState({ toast: null });
  },
};

export const dialog = {
  /** Resolves true on confirm, false on cancel / dismiss. */
  confirm(options: DialogOptions): Promise<boolean> {
    return new Promise((resolve) => {
      useOverlayStore.getState().dialog?.resolve(false);
      useOverlayStore.setState({ dialog: { ...options, resolve } });
    });
  },
  close(confirmed: boolean): void {
    const current = useOverlayStore.getState().dialog;
    useOverlayStore.setState({ dialog: null });
    current?.resolve(confirmed);
  },
};

export const sheet = {
  open(options: SheetOptions): void {
    useOverlayStore.setState({ sheet: options });
  },
  close(): void {
    useOverlayStore.setState({ sheet: null });
  },
};
