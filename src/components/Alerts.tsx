import { useSim } from '../store/sim';
import { useUnackedWarnings, useWarnings } from '../hooks/useDash';
import { TONE_VAR } from '../config/safety';

/**
 * Bottom warning bar. Shows the most severe un-acknowledged warning as a
 * banner; acknowledged ones stay as compact chips so nothing silently
 * disappears while the condition persists.
 */
export function WarningBar({ criticalOnly = false }: { criticalOnly?: boolean }) {
  const all = useWarnings().filter((w) => !criticalOnly || w.level === 'critical');
  const unacked = useUnackedWarnings().filter((w) => !criticalOnly || w.level === 'critical');
  const pit = useSim((s) => s.pit);
  const ack = useSim((s) => s.ackAll);
  const top = unacked[0];

  if (top) {
    return (
      <button className={`warnbar banner lvl-${top.level}`} onClick={ack} title="Acknowledge (A)">
        <span className="wb-icon">{top.level === 'critical' ? '!!' : '!'}</span>
        <span className="wb-text">{top.def.label}</span>
        {unacked.length > 1 && <span className="wb-more">+{unacked.length - 1}</span>}
        <span className="wb-ack">ACK</span>
      </button>
    );
  }
  return (
    <div className="warnbar chips">
      {pit && <span className="chip chip-info">PIT LIMITER</span>}
      {all.map((w) => (
        <span key={w.def.id} className={`chip lvl-${w.level}`}>
          {w.def.short}
        </span>
      ))}
      {!pit && all.length === 0 && <span className="chip chip-quiet">NO WARNINGS</span>}
    </div>
  );
}

/** Separate, explicitly-labelled block of SIMULATED safety demo signals. */
export function SafetyStrip({ variant = 'compact' }: { variant?: 'compact' | 'full' }) {
  const items = useSim((s) => s.safety).filter((x) => x.enabled);
  if (!items.length) return null;
  return (
    <div className={`safety safety-${variant}`} aria-label="Simulated safety status demonstration signals">
      <span className="safety-tag" title="Simulated demonstration signals — not a safety system">
        SIM
        <br />
        DEMO
      </span>
      {items.map((x) => {
        const st = x.states[x.index] ?? x.states[0];
        return (
          <div key={x.id} className={`sf sf-${st.tone}`} title={x.description}>
            <span className="sf-k">{x.label}</span>
            <span className="sf-v" style={{ color: TONE_VAR[st.tone] }}>
              {st.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
