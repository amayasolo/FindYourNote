import { useEffect } from 'react';
import { PIANO_KEYS } from '../lib/music';
import type { Note } from '../lib/music';

// QWERTY → MIDI mapping, centred around C4 (60)
// White keys: Z row = C4 to E5, Q row = C5 to E6
// Black keys: A row = C#4 to D#5, number row = C#5 to A#5
const KEY_MAP: Record<string, number> = {
  // White keys, lower octave (C4 to B4)
  z: 60, x: 62, c: 64, v: 65, b: 67, n: 69, m: 71,
  // White keys, continuing (C5 to E5)
  ',': 72, '.': 74, '/': 76,
  // Black keys lower (C#4 to A#4)
  s: 61, d: 63, g: 66, h: 68, j: 70,
  // Black keys continuing (C#5 to D#5)
  l: 73, ';': 75,
  // White keys, upper octave (C5 to B5)
  q: 72, w: 74, e: 76, r: 77, t: 79, y: 81, u: 83,
  // Black keys upper (C#5 to A#5)
  '2': 73, '3': 75, '5': 78, '6': 80, '7': 82,
};

const MIDI_TO_NOTE = new Map<number, Note>(
  PIANO_KEYS.map((note) => [note.midi, note]),
);

interface UseKeyboardProps {
  enabled: boolean;
  onKeyPress: (note: Note) => void;
  onClear: () => void;
}

export function useKeyboard({ enabled, onKeyPress, onClear }: UseKeyboardProps) {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        onClear();
        return;
      }

      const midi = KEY_MAP[e.key.toLowerCase()];
      if (midi === undefined) return;

      const note = MIDI_TO_NOTE.get(midi);
      if (note) {
        e.preventDefault();
        onKeyPress(note);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, onKeyPress, onClear]);
}

// Expose the map so the piano can render key labels
export { KEY_MAP };
