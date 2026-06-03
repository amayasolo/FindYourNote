import { PIANO_KEYS } from '../../lib/music';
import type { Note } from '../../lib/music';

const WHITE_W = 38;
const BLACK_W = 24;
const WHITE_H = 160;
const BLACK_H = 98;

const BLACK_KEY_OCTAVE_OFFSET: Record<number, number> = {
  1:  WHITE_W * 1 - BLACK_W / 2,
  3:  WHITE_W * 2 - BLACK_W / 2,
  6:  WHITE_W * 4 - BLACK_W / 2,
  8:  WHITE_W * 5 - BLACK_W / 2,
  10: WHITE_W * 6 - BLACK_W / 2,
};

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
      <div className="flex justify-center min-w-full py-5">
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
                  width: WHITE_W - 1,
                  height: WHITE_H,
                  zIndex: 1,
                }}
                className={`rounded-b-lg flex items-end justify-center pb-2 text-xs font-medium transition-all select-none cursor-pointer ${
                  isSelected
                    ? 'bg-brand-teal text-white shadow-none'
                    : 'bg-white text-slate-300 hover:bg-[#c8f0f1] border border-slate-200'
                }`}
              >
                {note.name === 'C' && (
                  <span className={isSelected ? 'text-white/80' : 'text-slate-300'}>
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
                  boxShadow: isSelected ? 'none' : '0 4px 8px rgba(0,0,0,0.5)',
                }}
                className={`rounded-b-md transition-all select-none cursor-pointer ${
                  isSelected
                    ? 'bg-brand-teal'
                    : 'bg-slate-800 hover:bg-[#3a9ea0]'
                }`}
              />
            );
          })}

        </div>
      </div>
    </div>
  );
}
