import { useState, useRef, useEffect, useCallback } from 'react';
import { freqToMidi, midiToNoteName } from '../../lib/music';

export interface DetectedNote {
  note: string;
  midi: number;
  time: number;
  frequency: number;
}

export type VocalStyle = 'classical' | 'rnb-soul' | 'jazz' | 'gospel' | 'country' | 'alternative';

export const VOCAL_STYLES: { value: VocalStyle; label: string }[] = [
  { value: 'classical', label: 'Classical' },
  { value: 'rnb-soul', label: 'R&B / Soul' },
  { value: 'jazz', label: 'Jazz' },
  { value: 'gospel', label: 'Gospel' },
  { value: 'country', label: 'Country' },
  { value: 'alternative', label: 'Alternative' },
];

const MAX_DURATION = 30;
const BAR_COUNT = 50;

interface RecorderProps {
  onAnalyze: (notes: DetectedNote[], duration: number, style: VocalStyle) => void;
  isAnalyzing: boolean;
}

function detectPitch(buffer: Float32Array, sampleRate: number): number | null {
  const SIZE = buffer.length;
  const HALF = Math.floor(SIZE / 2);

  let rms = 0;
  for (let i = 0; i < SIZE; i++) rms += buffer[i] * buffer[i];
  if (Math.sqrt(rms / SIZE) < 0.01) return null;

  let bestOffset = -1;
  let bestCorr = 0;
  let lastCorr = 1;

  for (let offset = 1; offset < HALF; offset++) {
    let corr = 0;
    for (let i = 0; i < HALF; i++) corr += Math.abs(buffer[i] - buffer[i + offset]);
    corr = 1 - corr / HALF;
    if (corr > 0.9 && corr > lastCorr) {
      bestCorr = corr;
      bestOffset = offset;
    }
    lastCorr = corr;
  }

  return bestOffset > 0 && bestCorr > 0.01 ? sampleRate / bestOffset : null;
}

export default function Recorder({ onAnalyze, isAnalyzing }: RecorderProps) {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [bars, setBars] = useState<number[]>(Array(BAR_COUNT).fill(0));
  const [style, setStyle] = useState<VocalStyle>('rnb-soul');

  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const animRef = useRef<number | null>(null);
  const pitchBuffer = useRef<Float32Array | null>(null);
  const detectedNotes = useRef<DetectedNote[]>([]);
  const lastNote = useRef<string | null>(null);
  const startTime = useRef(0);
  const elapsedRef = useRef(0);
  const lastPitchTime = useRef(0);

  const cleanup = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (animRef.current) cancelAnimationFrame(animRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    audioCtxRef.current?.close();
    audioCtxRef.current = null;
    analyserRef.current = null;
  }, []);

  useEffect(() => () => cleanup(), [cleanup]);

  const stop = useCallback((fromTimer = false) => {
    cleanup();
    mediaRecorderRef.current?.stop();
    setRecording(false);
    setBars(Array(BAR_COUNT).fill(0));
    const duration = fromTimer ? MAX_DURATION : elapsedRef.current;
    onAnalyze([...detectedNotes.current], duration, style);
  }, [cleanup, onAnalyze, style]);

  const start = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;

      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      analyserRef.current = analyser;
      pitchBuffer.current = new Float32Array(analyser.fftSize);

      audioCtx.createMediaStreamSource(stream).connect(analyser);

      const mr = new MediaRecorder(stream);
      mediaRecorderRef.current = mr;
      mr.start();

      detectedNotes.current = [];
      lastNote.current = null;
      elapsedRef.current = 0;
      startTime.current = Date.now();
      lastPitchTime.current = 0;
      setElapsed(0);
      setRecording(true);

      // Timer
      timerRef.current = setInterval(() => {
        elapsedRef.current += 1;
        setElapsed((e) => {
          if (e + 1 >= MAX_DURATION) {
            clearInterval(timerRef.current!);
            stop(true);
          }
          return e + 1;
        });
      }, 1000);

      // Animation + pitch detect loop
      const vizBuffer = new Uint8Array(analyser.fftSize);

      const loop = () => {
        if (!analyserRef.current) return;

        // Amplitude bars (every frame)
        analyserRef.current.getByteTimeDomainData(vizBuffer);
        const step = Math.floor(vizBuffer.length / BAR_COUNT);
        const newBars = Array.from({ length: BAR_COUNT }, (_, i) => {
          let sum = 0;
          for (let j = 0; j < step; j++) sum += Math.abs(vizBuffer[i * step + j] - 128);
          return (sum / step) / 128;
        });
        setBars(newBars);

        // Pitch detect every 80ms
        const now = Date.now();
        if (now - lastPitchTime.current > 80 && pitchBuffer.current) {
          lastPitchTime.current = now;
          analyserRef.current.getFloatTimeDomainData(pitchBuffer.current as Float32Array<ArrayBuffer>);
          const freq = detectPitch(pitchBuffer.current, audioCtx.sampleRate);
          if (freq) {
            const midi = freqToMidi(freq);
            if (midi >= 36 && midi <= 84) {
              const noteName = midiToNoteName(midi);
              if (noteName !== lastNote.current) {
                detectedNotes.current.push({
                  note: noteName,
                  midi,
                  time: (now - startTime.current) / 1000,
                  frequency: freq,
                });
                lastNote.current = noteName;
              }
            }
          }
        }

        animRef.current = requestAnimationFrame(loop);
      };

      animRef.current = requestAnimationFrame(loop);
    } catch {
      alert('Microphone access is required. Please allow mic permissions and try again.');
    }
  }, [stop]);

  const progress = (elapsed / MAX_DURATION) * 100;

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Style selector */}
      {!recording && !isAnalyzing && (
        <div className="w-full">
          <p className="text-xs text-slate-500 uppercase tracking-widest mb-2">Vocal style</p>
          <div className="flex flex-wrap gap-2">
            {VOCAL_STYLES.map(({ value, label }) => (
              <button
                key={value}
                onClick={() => setStyle(value)}
                className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  style === value
                    ? 'bg-brand-teal text-white'
                    : 'bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Waveform */}
      <div className="flex items-center gap-px h-16 w-full">
        {bars.map((amp, i) => (
          <div
            key={i}
            className={`flex-1 rounded-full transition-all duration-75 ${
              recording ? 'bg-brand-teal' : 'bg-slate-200'
            }`}
            style={{ height: `${Math.max(3, amp * 64)}px` }}
          />
        ))}
      </div>

      {/* Timer */}
      {recording && (
        <div className="text-center">
          <div className="text-5xl font-mono font-bold text-slate-900 tabular-nums">
            {String(Math.floor(elapsed / 60)).padStart(2, '0')}:{String(elapsed % 60).padStart(2, '0')}
          </div>
          <p className="text-slate-500 text-sm mt-1">{MAX_DURATION - elapsed}s remaining</p>
          <div className="mt-3 w-48 h-1 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-brand-teal rounded-full transition-all duration-1000"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Button */}
      {!isAnalyzing ? (
        <button
          onClick={recording ? () => stop(false) : start}
          className={`relative w-20 h-20 rounded-full flex items-center justify-center transition-all duration-200 shadow-xl ${
            recording
              ? 'bg-brand-stop hover:bg-brand-stop-dark scale-110'
              : 'bg-brand-teal hover:bg-brand-teal-dark'
          }`}
        >
          {recording ? (
            <div className="w-7 h-7 bg-white rounded-sm" />
          ) : (
            <div className="w-7 h-7 rounded-full bg-white/30 flex items-center justify-center">
              <div className="w-5 h-5 rounded-full bg-white" />
            </div>
          )}
          {recording && (
            <span className="absolute top-0 right-0 w-3.5 h-3.5 bg-brand-stop-soft rounded-full border-2 border-white animate-ping" />
          )}
        </button>
      ) : (
        <div className="flex flex-col items-center gap-3 py-4">
          <div className="w-10 h-10 rounded-full border-4 border-brand-teal border-t-transparent animate-spin" />
          <p className="text-slate-500 text-sm">Analyzing your run…</p>
        </div>
      )}

      {!recording && !isAnalyzing && (
        <p className="text-slate-600 text-xs">
          Tap record, sing your run, tap stop — max {MAX_DURATION}s
        </p>
      )}

      {recording && (
        <p className="text-xs text-slate-600">
          Style: <span className="text-brand-teal">{VOCAL_STYLES.find((s) => s.value === style)?.label}</span>
        </p>
      )}
    </div>
  );
}
