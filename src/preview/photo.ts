import { create } from 'zustand';
import { useSettings } from '../store/settings';
import type { Corners } from '../config/display';

/**
 * Reference photo of the team's steering wheel.
 * Sources, in priority order:
 *  1. a photo uploaded in the app (kept in this browser's localStorage);
 *  2. public/reference/wheel.jpg committed to the repo (shared with the team),
 *     with optional public/reference/wheel.json → { "corners": [[x,y]×4] }.
 */

const KEY = 'h2t-wheel-photo';
const REPO_PHOTO = `${import.meta.env.BASE_URL}reference/wheel.jpg`;
const REPO_CAL = `${import.meta.env.BASE_URL}reference/wheel.json`;
const MAX_DIM = 1800;

interface PhotoState {
  src: string | null;
  w: number;
  h: number;
  origin: 'upload' | 'repo' | null;
  status: string | null;
  init: () => void;
  loadFile: (file: File) => Promise<void>;
  clear: () => void;
}

function measure(src: string): Promise<{ w: number; h: number; img: HTMLImageElement }> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res({ w: img.naturalWidth, h: img.naturalHeight, img });
    img.onerror = () => rej(new Error('Image could not be decoded'));
    img.src = src;
  });
}

let initialised = false;

export const usePhoto = create<PhotoState>()((set, get) => ({
  src: null,
  w: 0,
  h: 0,
  origin: null,
  status: null,
  init: () => {
    if (initialised) return;
    initialised = true;
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(KEY);
    } catch {
      /* storage unavailable */
    }
    if (stored) {
      measure(stored)
        .then(({ w, h }) => set({ src: stored, w, h, origin: 'upload' }))
        .catch(() => set({ status: 'Stored photo could not be read' }));
      return;
    }
    measure(REPO_PHOTO)
      .then(({ w, h }) => {
        set({ src: REPO_PHOTO, w, h, origin: 'repo' });
        if (!useSettings.getState().display.corners) {
          fetch(REPO_CAL)
            .then((r) => (r.ok ? r.json() : null))
            .then((j: { corners?: Corners } | null) => {
              if (j?.corners?.length === 4) useSettings.getState().setCorners(j.corners);
            })
            .catch(() => undefined);
        }
      })
      .catch(() => undefined); // no repo photo — schematic preview is used
  },
  loadFile: async (file) => {
    set({ status: 'Loading photo…' });
    try {
      const url = URL.createObjectURL(file);
      const { w, h, img } = await measure(url);
      const k = Math.min(1, MAX_DIM / Math.max(w, h));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(w * k);
      canvas.height = Math.round(h * k);
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      const data = canvas.toDataURL('image/jpeg', 0.86);
      let status = 'Photo loaded — drag the four corners onto the display opening';
      try {
        localStorage.setItem(KEY, data);
      } catch {
        status = 'Photo loaded for this session only (too large to store in the browser)';
      }
      useSettings.getState().setCorners(null);
      set({ src: data, w: canvas.width, h: canvas.height, origin: 'upload', status });
    } catch {
      set({ status: 'Could not read that image. Use JPG or PNG (HEIC is not supported by most browsers).' });
    }
  },
  clear: () => {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    initialised = false;
    set({ src: null, w: 0, h: 0, origin: null, status: 'Photo removed' });
    useSettings.getState().setCorners(null);
    get().init();
  },
}));

/** A sensible starting quad: centred, matching the opening's aspect ratio. */
export function defaultCorners(imgW: number, imgH: number, screenW: number, screenH: number): Corners {
  const wN = 0.42;
  const hN = Math.min(0.8, (wN * imgW * (screenH / screenW)) / imgH);
  const x0 = 0.5 - wN / 2,
    y0 = 0.45 - hN / 2;
  return [
    [x0, y0],
    [x0 + wN, y0],
    [x0 + wN, y0 + hN],
    [x0, y0 + hN],
  ];
}
