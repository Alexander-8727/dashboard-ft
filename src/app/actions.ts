import { useSim } from '../store/sim';
import { useDashUi } from '../dash/uiStore';

/** Gear shift with driver feedback when the shift is refused. */
export function shift(dir: 1 | -1) {
  const reason = useSim.getState().shift(dir);
  if (reason === 'OVER-REV BLOCKED') useDashUi.getState().notify('DOWNSHIFT BLOCKED · OVER-REV');
}
