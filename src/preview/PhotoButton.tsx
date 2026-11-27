import { useRef } from 'react';
import { usePhoto } from './photo';

export function PhotoButton({ label = 'Load wheel photo…' }: { label?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const loadFile = usePhoto((s) => s.loadFile);
  return (
    <>
      <button className="btn btn-default" onClick={() => ref.current?.click()}>
        {label}
      </button>
      <input
        ref={ref}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) loadFile(f);
          e.target.value = '';
        }}
      />
    </>
  );
}
