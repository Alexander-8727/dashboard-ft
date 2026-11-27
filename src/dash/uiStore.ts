import { create } from 'zustand';
import type { Level } from '../types';
import type { WarningId } from './warnings';

/** Dashboard-local UI state (driver acknowledgements, toasts). */
interface DashUiState {
  acked: Partial<Record<WarningId, Level>>;
  toast: { id: number; text: string } | null;
  ack: (active: { id: WarningId; level: Level }[]) => void;
  /** Drop acknowledgements for warnings that have cleared, so they re-arm. */
  syncAcks: (activeIds: WarningId[]) => void;
  notify: (text: string) => void;
}

let toastId = 0;

export const useDashUi = create<DashUiState>()((set, get) => ({
  acked: {},
  toast: null,
  ack: (active) =>
    set((s) => {
      const acked = { ...s.acked };
      for (const w of active) acked[w.id] = w.level;
      return { acked };
    }),
  syncAcks: (ids) => {
    const acked = get().acked;
    const keys = Object.keys(acked) as WarningId[];
    if (!keys.some((k) => !ids.includes(k))) return;
    const next: typeof acked = {};
    for (const k of keys) if (ids.includes(k)) next[k] = acked[k];
    set({ acked: next });
  },
  notify: (text) => {
    const id = ++toastId;
    set({ toast: { id, text } });
    setTimeout(() => {
      if (get().toast?.id === id) set({ toast: null });
    }, 2200);
  },
}));
