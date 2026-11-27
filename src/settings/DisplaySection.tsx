import { useState } from 'react';
import { useSettings } from '../store/settings';
import { usePhoto, defaultCorners } from '../preview/photo';
import { ASPECT_PRESETS, DISPLAY_PRESETS, PX_PER_MM, contentScale, screenPx } from '../config/display';
import { Btn, Field, Section, Segmented, Slider, Toggle } from './controls';
import { PhotoButton } from '../preview/PhotoButton';

/** Typography constants mirrored from screen.css, for the physical-size readout. */
const GEAR_FONT_PX = 200;
const CAP_HEIGHT = 0.7;
const MIN_TEXT_PX = 14;

function MmInput({ value, onChange, min, max, step = 0.5 }: { value: number; onChange: (v: number) => void; min: number; max: number; step?: number }) {
  return (
    <div className="mm-in">
      <Slider value={value} min={min} max={max} step={step} onChange={onChange} format={(v) => `${v} mm`} />
      <input
        type="number"
        className="num-in"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          const v = Number(e.target.value);
          if (Number.isFinite(v)) onChange(v);
        }}
      />
    </div>
  );
}

export function DisplaySection() {
  const d = useSettings((s) => s.display);
  const setDisplay = useSettings((s) => s.setDisplay);
  const setScrews = useSettings((s) => s.setScrews);
  const setCorners = useSettings((s) => s.setCorners);
  const gearScale = useSettings((s) => s.sizes.gear);
  const photo = usePhoto();
  const [lock, setLock] = useState(false);
  const [showJson, setShowJson] = useState(false);
  const px = screenPx(d);
  const ratio = d.widthMm / d.heightMm;
  const preset = DISPLAY_PRESETS.find((p) => p.widthMm === d.widthMm && p.heightMm === d.heightMm)?.id ?? 'custom';
  const usableW = d.widthMm - 2 * d.marginXmm;
  const usableH = d.heightMm - 2 * d.marginYmm;
  const k = contentScale(d);
  const gearMm = ((GEAR_FONT_PX * gearScale * CAP_HEIGHT * k) / PX_PER_MM).toFixed(0);
  const corners = d.corners ?? (photo.src ? defaultCorners(photo.w, photo.h, px.w, px.h) : null);
  const json = corners ? JSON.stringify({ corners: corners.map(([x, y]) => [+x.toFixed(4), +y.toFixed(4)]) }, null, 2) : '';

  return (
    <Section id="display" title="Display & mounting" aside={<span className="pill">{preset === 'custom' ? 'CUSTOM' : 'PRESET'}</span>}>
      <p className="note">
        The dashboard is laid out in millimetres of the real display opening (4 design px = 1 mm), so text and gear sizes below are physical
        sizes on the wheel. The 180 × 80–90 mm opening is <b>provisional</b> — enter measured values here.
      </p>
      <Field label="Preset">
        <Segmented
          value={preset}
          onChange={(id) => {
            const p = DISPLAY_PRESETS.find((x) => x.id === id);
            if (p) setDisplay({ widthMm: p.widthMm, heightMm: p.heightMm });
          }}
          options={[
            ...DISPLAY_PRESETS.map((p) => ({ value: p.id, label: p.label, title: p.note })),
            { value: 'custom', label: 'Custom' },
          ]}
        />
      </Field>
      <Field label="Opening width">
        <MmInput
          value={d.widthMm}
          min={60}
          max={300}
          onChange={(v) => setDisplay(lock ? { widthMm: v, heightMm: +(v / ratio).toFixed(1) } : { widthMm: v })}
        />
      </Field>
      <Field label="Opening height">
        <MmInput
          value={d.heightMm}
          min={30}
          max={160}
          onChange={(v) => setDisplay(lock ? { heightMm: v, widthMm: +(v * ratio).toFixed(1) } : { heightMm: v })}
        />
      </Field>
      <Field label="Aspect ratio" hint={`Current ${ratio.toFixed(2)} : 1`}>
        <div className="row">
          {ASPECT_PRESETS.map((a) => (
            <Btn
              key={a.label}
              variant="ghost"
              active={Math.abs(ratio - a.ratio) < 0.01}
              onClick={() => setDisplay({ heightMm: +(d.widthMm / a.ratio).toFixed(1) })}
              title="Keep width, adjust height"
            >
              {a.label}
            </Btn>
          ))}
          <Toggle checked={lock} onChange={setLock} label="Lock" />
        </div>
      </Field>
      <Field label="Hidden margin X" hint="Covered by the frame, each side">
        <MmInput value={d.marginXmm} min={0} max={15} onChange={(v) => setDisplay({ marginXmm: v })} />
      </Field>
      <Field label="Hidden margin Y">
        <MmInput value={d.marginYmm} min={0} max={15} onChange={(v) => setDisplay({ marginYmm: v })} />
      </Field>
      <Field label="Mounting screws" hint="Schematic view">
        <div className="row">
          <Segmented
            size="sm"
            value={String(d.screws.count)}
            onChange={(v) => setScrews({ count: Number(v) as 0 | 4 | 6 })}
            options={[
              { value: '0', label: 'NONE' },
              { value: '4', label: '4' },
              { value: '6', label: '6' },
            ]}
          />
          <span className="muted">offset</span>
          <input type="number" className="num-in" value={d.screws.offsetMm} min={2} max={20} step={0.5} onChange={(e) => setScrews({ offsetMm: Number(e.target.value) || 0 })} />
          <span className="muted">Ø</span>
          <input type="number" className="num-in" value={d.screws.diameterMm} min={1} max={8} step={0.5} onChange={(e) => setScrews({ diameterMm: Number(e.target.value) || 0 })} />
          <span className="muted">mm</span>
        </div>
      </Field>
      <Field label="Show usable-area guide">
        <Toggle checked={d.guides} onChange={(guides) => setDisplay({ guides })} />
      </Field>
      <div className="readout">
        <div>
          <b>
            {usableW.toFixed(1)} × {usableH.toFixed(1)} mm
          </b>
          <span>usable area</span>
        </div>
        <div>
          <b>≈ {gearMm} mm</b>
          <span>gear digit height</span>
        </div>
        <div>
          <b className={k < 1 ? 'warn-text' : ''}>{((MIN_TEXT_PX * k) / PX_PER_MM).toFixed(1)} mm</b>
          <span>smallest text</span>
        </div>
        <div>
          <b>
            {px.w} × {px.h}
          </b>
          <span>design px</span>
        </div>
      </div>
      {k < 1 && (
        <p className="note warn-note">
          This opening is smaller than the layouts' minimum canvas, so all content is scaled to {Math.round(k * 100)} % to fit. Text gets
          physically smaller — consider hiding parameters or using the MINIMAL layout.
        </p>
      )}

      <div className="subhead">
        <span>Steering wheel photo</span>
        <small>{photo.src ? (photo.origin === 'repo' ? 'from public/reference/wheel.jpg' : 'stored in this browser') : 'none loaded'}</small>
      </div>
      <p className="note">
        Load a straight-on photo of the wheel. In <b>ON WHEEL → PHOTO</b> view, use <b>Calibrate opening</b> to drag the four corners onto the
        display opening; the screen is then perspective-mapped into it. To share with the team, commit the photo as{' '}
        <code>public/reference/wheel.jpg</code> and the calibration as <code>public/reference/wheel.json</code>.
      </p>
      <div className="row">
        <PhotoButton />
        <Btn variant="ghost" onClick={photo.clear} disabled={photo.origin !== 'upload'}>
          Remove photo
        </Btn>
        <Btn variant="ghost" onClick={() => setCorners(null)} disabled={!d.corners}>
          Reset corners
        </Btn>
        <Btn variant="ghost" onClick={() => setShowJson(!showJson)} disabled={!corners}>
          {showJson ? 'Hide' : 'Show'} calibration JSON
        </Btn>
      </div>
      {photo.status && <p className="note">{photo.status}</p>}
      {showJson && corners && <textarea className="json-out" readOnly value={json} rows={8} onFocus={(e) => e.target.select()} />}
    </Section>
  );
}
