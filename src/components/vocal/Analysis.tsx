import type { VocalStyle } from './Recorder';
import { VOCAL_STYLES } from './Recorder';

interface AnalysisProps {
  analysis: string;
  style: VocalStyle;
  duration: number;
  noteCount: number;
  onReset: () => void;
}

function renderText(text: string) {
  return text.split('\n').map((line, i) => {
    if (!line.trim()) return <div key={i} className="h-2" />;

    // Lines like "**Heading**" or "1. **Heading**"
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <p key={i} className="text-slate-700 leading-relaxed">
        {parts.map((part, j) =>
          part.startsWith('**') ? (
            <strong key={j} className="text-slate-900 font-semibold">
              {part.slice(2, -2)}
            </strong>
          ) : (
            part
          )
        )}
      </p>
    );
  });
}

export default function Analysis({ analysis, style, duration, noteCount, onReset }: AnalysisProps) {
  const styleLabel = VOCAL_STYLES.find((s) => s.value === style)?.label ?? style;

  return (
    <div className="space-y-4">
      {/* Stats bar */}
      <div className="flex gap-4 text-xs">
        <div className="px-3 py-1.5 rounded-md bg-slate-100 border border-slate-200">
          <span className="text-slate-500">Style: </span>
          <span className="text-brand-teal font-medium">{styleLabel}</span>
        </div>
        <div className="px-3 py-1.5 rounded-md bg-slate-100 border border-slate-200">
          <span className="text-slate-500">Duration: </span>
          <span className="text-slate-700 font-medium">{Math.round(duration)}s</span>
        </div>
        <div className="px-3 py-1.5 rounded-md bg-slate-100 border border-slate-200">
          <span className="text-slate-500">Pitches: </span>
          <span className="text-slate-700 font-medium">{noteCount}</span>
        </div>
      </div>

      {/* Analysis content */}
      <div className="rounded-xl bg-slate-50 border border-slate-200 p-6 space-y-1">
        {renderText(analysis)}
      </div>

      <button
        onClick={onReset}
        className="w-full py-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 text-sm font-medium transition-colors border border-slate-200"
      >
        Record Another Run
      </button>
    </div>
  );
}
