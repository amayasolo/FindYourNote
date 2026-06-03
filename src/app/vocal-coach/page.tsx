'use client';

import dynamic from 'next/dynamic';
import { useState, useCallback } from 'react';
import Header from '../../components/Header';
import Analysis from '../../components/vocal/Analysis';
import type { DetectedNote, VocalStyle } from '../../components/vocal/Recorder';

const Recorder = dynamic(() => import('../../components/vocal/Recorder'), { ssr: false });

type PageState = 'idle' | 'analyzing' | 'done' | 'error';

interface AnalysisResult {
  analysis: string;
  style: VocalStyle;
  duration: number;
  noteCount: number;
}

export default function VocalCoachPage() {
  const [state, setState] = useState<PageState>('idle');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleAnalyze = useCallback(async (
    notes: DetectedNote[],
    duration: number,
    style: VocalStyle,
  ) => {
    setState('analyzing');
    try {
      const res = await fetch('/api/analyze-vocal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes, duration, style }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error ?? 'Analysis failed');
      setResult({ analysis: data.analysis, style, duration, noteCount: notes.length });
      setState('done');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong');
      setState('error');
    }
  }, []);

  const reset = useCallback(() => {
    setState('idle');
    setResult(null);
    setErrorMsg('');
  }, []);

  return (
    <>
      <Header />
      <main className="max-w-2xl mx-auto px-4 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Vocal Coach</h1>
          <p className="text-slate-500 mt-1">
            Record a run (max 30s), choose your style, get targeted coaching feedback.
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-8 shadow-sm">
          {(state === 'idle' || state === 'analyzing') && (
            <Recorder onAnalyze={handleAnalyze} isAnalyzing={state === 'analyzing'} />
          )}

          {state === 'done' && result && (
            <Analysis
              analysis={result.analysis}
              style={result.style}
              duration={result.duration}
              noteCount={result.noteCount}
              onReset={reset}
            />
          )}

          {state === 'error' && (
            <div className="text-center space-y-4">
              <p className="text-brand-stop font-medium">Analysis failed</p>
              <p className="text-slate-500 text-sm">{errorMsg}</p>
              {errorMsg.includes('ANTHROPIC_API_KEY') && (
                <p className="text-slate-400 text-xs">
                  Add your <code className="text-brand-teal">ANTHROPIC_API_KEY</code> to{' '}
                  <code className="text-brand-teal">.env.local</code> to enable AI analysis.
                </p>
              )}
              <button
                onClick={reset}
                className="px-5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm transition-colors"
              >
                Try Again
              </button>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
