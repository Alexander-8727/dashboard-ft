import type { CSSProperties, MouseEvent, ReactNode, WheelEvent } from 'react';
import { useSettings } from '../store/settings';
import { useSim } from '../store/sim';
import { THEMES, THEME_SHORT } from '../config/themes';
import { ShiftLeds } from '../components/ShiftLeds';
import { Screen, SCREEN_H, SCREEN_W, themeVars } from './Screen';
import type { ScreenPage } from '../types';

export const WHEEL_W = 1240;
export const WHEEL_H = 760;
const SX = (WHEEL_W - SCREEN_W) / 2; // 220
const SY = 118;

/** Mirror an SVG path horizontally about the wheel centre. */
const LEFT_GRIP = 'M150 108 Q62 100 50 200 L36 566 Q36 706 150 708 Q204 708 210 642 L218 168 Q216 112 150 108 Z';
const RIGHT_GRIP = LEFT_GRIP.replace(/(\d+(?:\.\d+)?) (\d+(?:\.\d+)?)/g, (_, x, y) => `${WHEEL_W - Number(x)} ${y}`);
const PLATE =
  'M250 38 H990 Q1048 38 1054 96 L1062 606 Q1064 698 990 724 Q620 756 250 724 Q176 698 178 606 L186 96 Q192 38 250 38 Z';

function WheelButton({
  x,
  y,
  label,
  cap,
  onClick,
  active,
  title,
}: {
  x: number;
  y: number;
  label: string;
  cap: string;
  onClick: () => void;
  active?: boolean;
  title: string;
}) {
  return (
    <button
      className={'wbtn' + (active ? ' active' : '')}
      style={{ left: x, top: y, '--cap': cap } as CSSProperties}
      onClick={onClick}
      title={title}
      aria-label={title}
    >
      <span className="wbtn-cap" />
      <span className="wbtn-label">{label}</span>
    </button>
  );
}

function Rotary({
  x,
  y,
  label,
  options,
  index,
  onChange,
}: {
  x: number;
  y: number;
  label: string;
  options: string[];
  index: number;
  onChange: (i: number) => void;
}) {
  const n = options.length;
  const angleOf = (i: number) => -70 + (140 * i) / Math.max(1, n - 1);
  const step = (dir: number) => onChange((index + dir + n) % n);
  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    step(e.clientX - r.left < r.width / 2 ? -1 : 1);
  };
  const onWheel = (e: WheelEvent) => step(e.deltaY > 0 ? 1 : -1);
  return (
    <div className="rotary" style={{ left: x, top: y }}>
      {options.map((o, i) => {
        const a = (angleOf(i) * Math.PI) / 180;
        return (
          <span
            key={o + i}
            className={'rot-opt' + (i === index ? ' on' : '')}
            style={{ left: 60 + Math.sin(a) * 52, top: 60 - Math.cos(a) * 52 }}
          >
            {o}
          </span>
        );
      })}
      <button
        className="rot-knob"
        style={{ '--rot': `${angleOf(index)}deg` } as CSSProperties}
        onClick={onClick}
        onWheel={onWheel}
        title={`${label}: ${options[index]} — click left/right half or scroll to turn`}
        aria-label={`${label} rotary, ${options[index]}`}
      >
        <span className="rot-pointer" />
      </button>
      <span className="rot-label">{label}</span>
    </div>
  );
}

function Paddle({ side, onClick }: { side: 'left' | 'right'; onClick: () => void }) {
  const d = side === 'left' ? 'M66 150 L8 176 L8 348 L58 362 Z' : `M${WHEEL_W - 66} 150 L${WHEEL_W - 8} 176 L${WHEEL_W - 8} 348 L${WHEEL_W - 58} 362 Z`;
  const tx = side === 'left' ? 26 : WHEEL_W - 26;
  return (
    <g className="paddle" onClick={onClick} role="button" aria-label={side === 'left' ? 'Downshift paddle' : 'Upshift paddle'}>
      <title>{side === 'left' ? 'Downshift (↓)' : 'Upshift (↑)'}</title>
      <path d={d} />
      <text x={tx} y={262} textAnchor="middle">
        {side === 'left' ? '−' : '+'}
      </text>
    </g>
  );
}

export function SteeringWheel({ page, children }: { page: ScreenPage; children?: ReactNode }) {
  const wheel = useSettings((s) => s.wheel);
  const colors = useSettings((s) => s.colors);
  const themeId = useSettings((s) => s.themeId);
  const applyTheme = useSettings((s) => s.applyTheme);
  const brightness = useSettings((s) => s.brightness);
  const setBrightness = useSettings((s) => s.setBrightness);
  const cyclePage = useSettings((s) => s.cyclePage);
  const cycleLayout = useSettings((s) => s.cycleLayout);
  const sim = useSim();

  const themeIdx = Math.max(0, THEMES.findIndex((t) => t.id === themeId));
  const BRIGHT = [0.4, 0.55, 0.7, 0.85, 1];
  const brightIdx = BRIGHT.reduce((best, b, i) => (Math.abs(b - brightness) < Math.abs(BRIGHT[best] - brightness) ? i : best), 0);

  return (
    <div className="wheel" style={{ width: WHEEL_W, height: WHEEL_H, ...themeVars(colors) }}>
      <svg className="wheel-svg" viewBox={`0 0 ${WHEEL_W} ${WHEEL_H}`} width={WHEEL_W} height={WHEEL_H}>
        <defs>
          <pattern id="carbon" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="8" height="8" fill="#15171b" />
            <rect width="4" height="4" fill="#1c1f24" />
            <rect x="4" y="4" width="4" height="4" fill="#1c1f24" />
          </pattern>
          <pattern id="grip" width="6" height="6" patternUnits="userSpaceOnUse">
            <rect width="6" height="6" fill="#0d0e10" />
            <circle cx="3" cy="3" r="1.1" fill="#17181b" />
          </pattern>
          <linearGradient id="plateShade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.07" />
            <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="1" stopColor="#000000" stopOpacity="0.35" />
          </linearGradient>
        </defs>
        {wheel.paddles && (
          <>
            <Paddle side="left" onClick={() => sim.shift(-1)} />
            <Paddle side="right" onClick={() => sim.shift(1)} />
          </>
        )}
        <path d={LEFT_GRIP} fill="url(#grip)" className="grip" />
        <path d={RIGHT_GRIP} fill="url(#grip)" className="grip" />
        <path d={PLATE} fill="url(#carbon)" className="plate" />
        <path d={PLATE} fill="url(#plateShade)" />
        <rect x={SX - 10} y={SY - 10} width={SCREEN_W + 20} height={SCREEN_H + 20} rx={10} className="bezel" />
        {wheel.leds && <rect x={SX + 70} y={52} width={SCREEN_W - 140} height={50} rx={10} className="led-housing" />}
        <text x={WHEEL_W / 2} y={714} textAnchor="middle" className="wheel-brand">
          H₂T · FS PROTOTYPE · SIMULATION
        </text>
      </svg>

      {wheel.leds && (
        <div className="wheel-leds" style={{ left: SX + 84, top: 60, width: SCREEN_W - 168 }}>
          <ShiftLeds variant="physical" />
        </div>
      )}

      <div className="wheel-screen" style={{ left: SX, top: SY, width: SCREEN_W, height: SCREEN_H }}>
        {children ?? <Screen page={page} />}
      </div>

      {wheel.buttons && (
        <>
          <WheelButton x={112} y={206} label="N" cap="#ffd21f" onClick={sim.neutral} title="Neutral (N)" />
          <WheelButton x={112} y={300} label="PIT" cap="#2f7bff" onClick={sim.togglePit} active={sim.pit} title="Pit limiter (K)" />
          <WheelButton x={WHEEL_W - 112} y={206} label="PAGE" cap="#e9ecef" onClick={() => cyclePage(1)} title="Next screen page (P)" />
          <WheelButton x={WHEEL_W - 112} y={300} label="DISP" cap="#1fd36a" onClick={() => cycleLayout(1)} title="Next layout (L)" />
          <WheelButton x={500} y={652} label={sim.running ? 'STOP' : 'START'} cap="#ff2a2a" onClick={sim.toggle} active={sim.running} title="Start / stop simulation (Space)" />
          <WheelButton x={620} y={652} label="ACK" cap="#ffa600" onClick={sim.ackAll} title="Acknowledge warnings (A)" />
          <WheelButton
            x={740}
            y={652}
            label={sim.mode === 'auto' ? 'AUTO' : 'MAN'}
            cap="#8a919b"
            onClick={() => sim.setMode(sim.mode === 'auto' ? 'manual' : 'auto')}
            title="Toggle auto driver / manual control"
          />
        </>
      )}

      {wheel.rotaries && (
        <>
          <Rotary
            x={114}
            y={508}
            label="THEME"
            options={THEMES.map((t) => THEME_SHORT[t.id])}
            index={themeIdx}
            onChange={(i) => applyTheme(THEMES[i].id)}
          />
          <Rotary
            x={WHEEL_W - 114}
            y={508}
            label="BRIGHT"
            options={BRIGHT.map((b) => String(Math.round(b * 100)))}
            index={brightIdx}
            onChange={(i) => setBrightness(BRIGHT[i])}
          />
        </>
      )}
    </div>
  );
}
