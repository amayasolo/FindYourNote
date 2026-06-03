import { PIANO_KEYS } from '../../lib/music';
import type { Note } from '../../lib/music';

const WHITE_W = 40;
const BLACK_W = 26;
const WHITE_H = 160;
const BLACK_H = 100;

// Left-edge offset (px) of each black key within its octave
const BLACK_KEY_OCTAVE_OFFSET: Record<number, number> = {
  1: WHITE_W * 1 - BLACK_W / 2, // C#
  3: WHITE_W * 2 - BLACK_W / 2, // D#
  6: WHITE_W * 4 - BLACK_W / 2, // F#
  8: WHITE_W * 5 - BLACK_W / 2, // G#
  10: WHITE_W * 6 - BLACK_W / 2, // A#
};

// PIANO_KEYS starts at C3 (midi 48)
const START_MIDI = 48;

function getBlackKeyLeft(midi: number): number {
  const noteInOctave = midi % 12;
  const octavesSinceStart = Math.floor((midi - START_MIDI) / 12);
  return octavesSinceStart * 7 * WHITE_W + BLACK_KEY_OCTAVE_OFFSET[noteInOctave];
}

interface PianoProps {
  selected: Set<number>;
  onNoteClick: (note: Note) => void;
}

export default function Piano({ selected, onNoteClick }: PianoProps) {
  const whiteKeys = PIANO_KEYS.filter((n) => !n.isBlack);
  const blackKeys = PIANO_KEYS.filter((n) => n.isBlack);
  const totalWidth = whiteKeys.length * WHITE_W;

  return (
    <div className="overflow-x-auto">
      <div className="flex justify-center min-w-full py-4">
      <div className="relative" style={{ width: totalWidth, height: WHITE_H + 4 }}>
        {/* White keys */}
        {whiteKeys.map((note) => {
          const isSelected = selected.has(note.midi);
          return (
            <button
              key={note.midi}
              onClick={() => onNoteClick(note)}
              style={{
                position: 'absolute',
                left: whiteKeys.indexOf(note) * WHITE_W,
                width: WHITE_W - 2,
                height: WHITE_H,
                zIndex: 1,
              }}
              className={`rounded-b-md border flex items-end justify-center pb-1 text-xs font-semibold transition-colors select-none cursor-pointer ${
                isSelected
                  ? 'bg-brand-teal border-brand-teal text-white'
                  : 'bg-white border-slate-300 text-slate-400 hover:bg-brand-teal/10'
              }`}
            >
              {note.name === 'C' && (
                <span className={isSelected ? 'text-white' : 'text-slate-400'}>
                  {note.name}{note.octave}
                </span>
              )}
            </button>
          );
        })}

        {/* Black keys */}
        {blackKeys.map((note) => {
          const isSelected = selected.has(note.midi);
          return (
            <button
              key={note.midi}
              onClick={() => onNoteClick(note)}
              style={{
                position: 'absolute',
                left: getBlackKeyLeft(note.midi),
                width: BLACK_W,
                height: BLACK_H,
                zIndex: 10,
              }}
              className={`rounded-b text-xs font-semibold transition-colors select-none cursor-pointer ${
                isSelected
                  ? 'bg-brand-teal-dark text-white'
                  : 'bg-slate-900 hover:bg-slate-700 text-slate-500 border border-slate-700'
              }`}
            />
          );
        })}
      </div>
      </div>
    </div>
  );
}
