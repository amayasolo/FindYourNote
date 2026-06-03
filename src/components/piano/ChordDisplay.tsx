import type { ChordMatch, FunctionalAnalysis } from '../../lib/detection';
import type { Note } from '../../lib/music';
import { noteLabel } from '../../lib/music';

interface ChordDisplayProps {
  selected: Note[];
  matches: ChordMatch[];
  analysis: FunctionalAnalysis | null;
}

export default function ChordDisplay({ selected, matches, analysis }: ChordDisplayProps) {
  if (selected.length === 0) {
    return (
      <div className="rounded-xl bg-white border border-slate-200 p-6 text-center shadow-sm">
        <p className="text-slate-400 text-sm">Click notes on the keyboard to find chord matches</p>
      </div>
    );
  }

  if (selected.length === 1) {
    return (
      <div className="rounded-xl bg-white border border-slate-200 p-6 text-center shadow-sm">
        <p className="text-brand-teal font-semibold">{noteLabel(selected[0])}</p>
        <p className="text-slate-400 text-sm mt-1">Select at least 2 notes for chord detection</p>
      </div>
    );
  }

  const selectedNames = selected.map(noteLabel).join('  ·  ');
  const highConfidence = matches.filter((m) => m.confidence === 'high');
  const lowConfidence  = matches.filter((m) => m.confidence === 'low');

  // Show functional analysis prominently when the voicing is ambiguous or altered
  const showAnalysis = analysis && (
    analysis.function === 'altered-dominant' ||
    analysis.function === 'cluster' ||
    (analysis.function === 'ambiguous' && highConfidence.length === 0)
  );

  return (
    <div className="rounded-xl bg-white border border-slate-200 p-6 shadow-sm space-y-5">
      {/* Notes selected */}
      <div className="pb-4 border-b border-slate-100">
        <p className="text-xs text-slate-400 uppercase tracking-widest mb-1">Notes selected</p>
        <p className="text-slate-900 font-mono font-semibold text-lg">{selectedNames}</p>
      </div>

      {/* Functional analysis — shown for altered dominants and clusters */}
      {showAnalysis && analysis && (
        <div className="rounded-lg bg-brand-warn-soft border border-brand-warn-border p-4">
          <p className="text-xs text-brand-warn uppercase tracking-widest mb-1 font-medium">
            Functional analysis
          </p>
          <p className="text-slate-900 font-semibold text-base">{analysis.summary}</p>
          {analysis.tensions.length > 0 && (
            <p className="text-slate-600 text-sm mt-1 font-mono">
              {analysis.tensions.join('  ·  ')}
            </p>
          )}
          {analysis.missingNote && (
            <p className="text-brand-warn text-xs mt-2 italic">{analysis.missingNote}</p>
          )}
        </div>
      )}

      {/* High-confidence chord matches */}
      {highConfidence.length > 0 && (
        <div>
          <p className="text-xs text-slate-400 uppercase tracking-widest mb-2">
            {showAnalysis ? 'Possible chord labels' : `${highConfidence.length} chord match${highConfidence.length !== 1 ? 'es' : ''}`}
          </p>
          <div className="flex flex-wrap gap-2">
            {highConfidence.map((m, i) => (
              <div
                key={i}
                className={`px-3 py-2 rounded-lg border text-sm ${
                  i === 0 && !showAnalysis
                    ? 'bg-brand-teal/10 border-brand-teal/30 text-brand-teal-dark'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <span className="font-semibold">{m.fullName}</span>
                <span className="ml-2 text-xs text-slate-400">{m.inversionLabel}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Low-confidence matches — demoted to "other interpretations" */}
      {lowConfidence.length > 0 && (highConfidence.length > 0 || showAnalysis) && (
        <div>
          <p className="text-xs text-slate-300 uppercase tracking-widest mb-2">
            Other interpretations
          </p>
          <div className="flex flex-wrap gap-2">
            {lowConfidence.map((m, i) => (
              <div
                key={i}
                className="px-3 py-1.5 rounded-lg border border-slate-100 bg-white text-slate-400 text-xs"
              >
                <span className="font-medium">{m.fullName}</span>
                <span className="ml-1.5 text-slate-300">{m.inversionLabel}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* No matches at all */}
      {matches.length === 0 && !showAnalysis && (
        <p className="text-slate-400 text-sm">No chord match found — try adding or removing notes</p>
      )}

      {/* Fallback: only low-confidence with no analysis */}
      {highConfidence.length === 0 && !showAnalysis && lowConfidence.length > 0 && (
        <div>
          <p className="text-xs text-slate-400 uppercase tracking-widest mb-2">Possible matches</p>
          <div className="flex flex-wrap gap-2">
            {lowConfidence.map((m, i) => (
              <div
                key={i}
                className={`px-3 py-2 rounded-lg border text-sm ${
                  i === 0 ? 'bg-brand-teal/10 border-brand-teal/30 text-brand-teal-dark' : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <span className="font-semibold">{m.fullName}</span>
                <span className="ml-2 text-xs text-slate-400">{m.inversionLabel}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
