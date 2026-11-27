import type { CSSProperties } from 'react';
import { useSettings } from '../../store/settings';
import { useFrame } from '../hooks';
import { computeLeds } from '../leds';

interface Props {
  variant: 'screen' | 'mini' | 'preview';
  /** Fixed RPM to render (settings preview). */
  rpm?: number;
}

export function ShiftLeds({ variant, rpm: rpmProp }: Props) {
  const liveRpm = useFrame((f) => f.signals.rpm);
  const shift = useSettings((s) => s.shift);
  const colors = useSettings((s) => s.colors);
  const frame = computeLeds(rpmProp ?? liveRpm, shift, colors);
  const style = { '--flash-period': `${1 / shift.flashHz}s` } as CSSProperties;
  return (
    <div className={`leds leds--${variant}${frame.flashing ? ' is-flash' : ''}`} style={style} aria-label="Shift lights">
      {frame.lit.map((on, i) => (
        <span key={i} className={'led' + (on ? ' on' : '')} style={{ '--led': frame.colors[i] } as CSSProperties} />
      ))}
    </div>
  );
}
