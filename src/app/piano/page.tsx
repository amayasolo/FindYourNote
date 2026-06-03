'use client';

import dynamic from 'next/dynamic';
import { useState, useCallback } from 'react';
import Header from '../../components/Header';
import ChordDisplay from '../../components/piano/ChordDisplay';
import { detectAllChords, analyzeFunctionally } from '../../lib/detection';
import { noteLabel } from '../../lib/music';
import type { Note } from '../../lib/music';
import { useAudio } from '../../hooks/useAudio';

const Piano = dynamic(() => import('../../components/piano/Piano'), { ssr: false });

export default function PianoPage() {
  const [selected, setSelected] = useState<Map<number, Note>>(new Map());
  const { playNote, ready } = useAudio();

  const handleNoteClick = useCallback(
    async (note: Note) => {
      await playNote(note.midi);
      setSelected((prev) => {
        const next = new Map(prev);
        if (next.has(note.midi)) {
          next.delete(note.midi);
        } else {
          next.set(note.midi, note);
        }
        return next;
      });
    },
    [playNote],
  );

  const clear = useCallback(() => setSelected(new Map()), []);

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
        <div className="mb-4">
          <h1 className="text-3xl font-bold text-slate-900">Chord Finder</h1>
          <p className="text-slate-500 mt-1 text-sm">Click piano keys to select notes — chord matches appear below.</p>
        </div>

        {/* Note pills + Clear on the same row, right above the keyboard */}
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

        {/* Piano keyboard */}
        <div className="rounded-2xl bg-slate-950 border border-slate-800 mb-6">
          {!ready && (
            <p className="text-center text-slate-500 text-sm py-3">Loading piano samples…</p>
          )}
          <Piano selected={selectedMidis} onNoteClick={handleNoteClick} />
        </div>

        {/* Chord matches */}
        <ChordDisplay selected={selectedNotes} matches={matches} analysis={analysis} />
      </main>
    </>
  );
}
