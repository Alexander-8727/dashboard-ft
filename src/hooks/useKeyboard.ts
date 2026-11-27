import { useEffect } from 'react';
import { useSim } from '../store/sim';
import { useSettings } from '../store/settings';
import { ackAll } from '../dash/hooks';
import { shift } from '../app/actions';

export const SHORTCUTS: [string, string][] = [
  ['Space', 'Start / stop simulation'],
  ['↑ / ↓', 'Gear up / down'],
  ['N', 'Neutral'],
  ['W / S', 'Throttle / brake (manual mode, hold)'],
  ['L', 'Next layout'],
  ['P', 'Next screen page'],
  ['T', 'Next theme'],
  ['A', 'Acknowledge warnings'],
  ['K', 'Pit limiter'],
  ['V', 'Wheel / screen view'],
  ['R', 'Reset simulation'],
];

export function useKeyboard() {
  useEffect(() => {
    const isField = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      return !!t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA');
    };
    const down = (e: KeyboardEvent) => {
      if (isField(e) || e.metaKey || e.ctrlKey || e.altKey) return;
      const sim = useSim.getState();
      const set = useSettings.getState();
      switch (e.code) {
        case 'Space':
          e.preventDefault();
          sim.toggle();
          break;
        case 'ArrowUp':
          e.preventDefault();
          shift(1);
          break;
        case 'ArrowDown':
          e.preventDefault();
          shift(-1);
          break;
        case 'KeyN':
          sim.neutral();
          break;
        case 'KeyW':
          if (sim.mode === 'manual') sim.setManual({ throttle: 1 });
          break;
        case 'KeyS':
          if (sim.mode === 'manual') sim.setManual({ brake: 1 });
          break;
        case 'KeyL':
          set.cycleLayout(1);
          break;
        case 'KeyP':
          set.cyclePage(1);
          break;
        case 'KeyT':
          set.cycleTheme(1);
          break;
        case 'KeyA':
          ackAll();
          break;
        case 'KeyK':
          sim.togglePit();
          break;
        case 'KeyV':
          set.setView(set.view === 'wheel' ? 'screen' : 'wheel');
          break;
        case 'KeyR':
          sim.reset();
          break;
      }
    };
    const up = (e: KeyboardEvent) => {
      const sim = useSim.getState();
      if (sim.mode !== 'manual') return;
      if (e.code === 'KeyW') sim.setManual({ throttle: 0 });
      if (e.code === 'KeyS') sim.setManual({ brake: 0 });
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);
}
