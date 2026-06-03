'use client';

import dynamic from 'next/dynamic';
import { useState, useCallback } from 'react';
import Header from '../../components/Header';
import ChordDisplay from '../../components/piano/ChordDisplay';
import { detectAllChords, analyzeFunctionally } from '../../lib/detection';
import { noteLabel } from '../../lib/music';
import type { Note } from '../../lib/music';
import { useAudio } from '../../hooks/useAudio';
import { useKeyboard } from '../../hooks/useKeyboard';

const Piano = dynamic(() => import('../../components/piano/Piano'), { ssr: false });


export default function PianoPage() {
  const [selected, setSelected] = useState<Map<number, Note>>(new Map());
  const [keyboardEnabled, setKeyboardEnabled] = useState(false);
  const { playNote, ready } = useAudio();

  const handleNoteClick = useCallback(
    async (note: Note) => {
      await playNote(note.midi);
      setSelected((prev) => {
        const next = new Map(prev);
        if (next.has(note.midi)) next.delete(note.midi);
        else next.set(note.midi, note);
        return next;
      });
    },
    [playNote],
  );

  const clear = useCallback(() => setSelected(new Map()), []);

  useKeyboard({ enabled: keyboardEnabled, onKeyPress: handleNoteClick, onClear: clear });

  const selectedNotes = [...selected.values()].sort((a, b) => a.midi - b.midi);
  const selectedMidis = new Set(selected.keys());
  const selectedMidiArr = [...selected.keys()];
  const matches = detectAllChords(selectedMidiArr);
  const analysis = analyzeFunctionally(selectedMidiArr);

  return (
    <>
      <Header />
      <main className="max-w-5xl mx-auto px-4 py-12">
        {/* Page header */}
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Chord Finder</h1>
            <p className="text-slate-500 mt-1 text-sm">
              Click piano keys to select notes — chord matches appear below.
            </p>
          </div>

          {/* Keyboard toggle */}
          <button
            onClick={() => setKeyboardEnabled((v) => !v)}
            title={keyboardEnabled ? 'Disable keyboard input' : 'Enable keyboard input (Z/X/C… rows)'}
            className={`mt-1 shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              keyboardEnabled
                ? 'bg-brand-teal text-white border-brand-teal'
                : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300 hover:text-slate-700'
            }`}
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
              <rect x="1" y="3" width="14" height="10" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
              <rect x="3" y="5.5" width="2" height="2" rx="0.4" />
              <rect x="6.5" y="5.5" width="2" height="2" rx="0.4" />
              <rect x="10" y="5.5" width="2" height="2" rx="0.4" />
              <rect x="3" y="9" width="9" height="2" rx="0.4" />
            </svg>
            Keyboard
          </button>
        </div>

        {/* Note pills + Clear */}
        <div className="flex flex-wrap items-center gap-1.5 min-h-[28px] mb-3">
          {selectedNotes.length > 0 ? (
            <>
              {selectedNotes.map((n) => (
                <button
                  key={n.midi}
                  onClick={() => handleNoteClick(n)}
                  className="px-2.5 py-0.5 rounded-full bg-brand-teal/10 border border-brand-teal/40 text-brand-teal-dark text-xs font-mono hover:bg-slate-100 hover:border-slate-300 hover:text-slate-600 transition-colors"
                  title="Click to deselect"
                >
                  {noteLabel(n)}
                </button>
              ))}
              <button
                onClick={clear}
                className="ml-1 text-xs font-medium text-slate-500 hover:text-slate-700 border border-slate-300 hover:border-slate-400 px-2.5 py-0.5 rounded-full transition-colors"
              >
                Clear
              </button>
            </>
          ) : (
            <p className="text-slate-400 text-xs">No notes selected yet</p>
          )}
        </div>

        {/* Piano keyboard — always rendered, audio loads in background */}
        <div className="rounded-2xl bg-slate-950 border border-slate-800 mb-6 relative">
          {!ready && (
            <div className="absolute top-2 right-3 z-20 flex items-center gap-1.5 text-slate-600 text-xs">
              <div className="w-3 h-3 rounded-full border border-slate-600 border-t-transparent animate-spin" />
              <span>loading audio</span>
            </div>
          )}
          <Piano selected={selectedMidis} onNoteClick={handleNoteClick} />
        </div>

        {/* Chord matches */}
        <ChordDisplay selected={selectedNotes} matches={matches} analysis={analysis} />
      </main>
    </>
  );
}
