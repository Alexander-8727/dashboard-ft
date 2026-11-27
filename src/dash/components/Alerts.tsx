import { ackAll, useFrame, useUnackedWarnings, useWarnings } from '../hooks';
import { TONE_VAR } from '../../config/safety';

/**
 * Warning row. The most severe un-acknowledged warning is shown as a banner
 * that covers only this row (never gear / RPM / speed). Acknowledged warnings
 * remain as chips while the condition persists.
 */
export function WarningBar({ criticalOnly = false, children }: { criticalOnly?: boolean; children?: React.ReactNode }) {
  const all = useWarnings().filter((w) => !criticalOnly || w.level === 'critical');
  const unacked = useUnackedWarnings().filter((w) => !criticalOnly || w.level === 'critical');
  const pit = useFrame((f) => f.signals.pitLimiter);
  const top = unacked[0];

  return (
    <div className="warn-row-wrap">
      <div className="warn-row-content">
        {children}
        {(pit || all.length > 0) && (
          <div className="chips">
            {pit && <span className="chip chip-info">PIT</span>}
            {all.map((w) => (
              <span key={w.def.id} className={`chip lvl-${w.level}`}>
                {w.def.short}
              </span>
            ))}
          </div>
        )}
      </div>
      {top && (
        <button className={`banner lvl-${top.level}`} onClick={ackAll} title="Acknowledge (A)">
          <span className="wb-icon">!</span>
          <span className="wb-text">{top.def.label}</span>
          {unacked.length > 1 && <span className="wb-more">+{unacked.length - 1}</span>}
        </button>
      )}
    </div>
  );
}

/** Separate, explicitly labelled block of SIMULATED status demo signals. */
export function SafetyStrip() {
  const items = useFrame((f) => f.safety).filter((x) => x.enabled);
  const simulated = useFrame((f) => f.link.simulated);
  if (!items.length) return null;
  return (
    <div className="safety" aria-label="Simulated safety status demonstration signals">
      {simulated && (
        <span className="safety-tag" title="Simulated demonstration signals — not a safety system">
          SIM
        </span>
      )}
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
