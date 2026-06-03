import { useCallback, useEffect, useRef, useState } from 'react';

export function useAudio() {
  const [ready, setReady] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const samplerRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let disposed = false;
    import('tone').then(({ Sampler }) => {
      if (disposed) return;
      const sampler = new Sampler({
        urls: {
          A0: 'A0.mp3',
          C1: 'C1.mp3',
          'D#1': 'Ds1.mp3',
          'F#1': 'Fs1.mp3',
          A1: 'A1.mp3',
          C2: 'C2.mp3',
          'D#2': 'Ds2.mp3',
          'F#2': 'Fs2.mp3',
          A2: 'A2.mp3',
          C3: 'C3.mp3',
          'D#3': 'Ds3.mp3',
          'F#3': 'Fs3.mp3',
          A3: 'A3.mp3',
          C4: 'C4.mp3',
          'D#4': 'Ds4.mp3',
          'F#4': 'Fs4.mp3',
          A4: 'A4.mp3',
          C5: 'C5.mp3',
          'D#5': 'Ds5.mp3',
          'F#5': 'Fs5.mp3',
          A5: 'A5.mp3',
          C6: 'C6.mp3',
        },
        release: 1,
        baseUrl: 'https://tonejs.github.io/audio/salamander/',
        onload: () => {
          if (!disposed) setReady(true);
        },
      }).toDestination();
      samplerRef.current = sampler;
    });

    return () => {
      disposed = true;
      samplerRef.current?.dispose();
    };
  }, []);

  const playNote = useCallback(async (midi: number) => {
    if (!samplerRef.current?.loaded) return;
    const { start, Frequency } = await import('tone');
    await start();
    samplerRef.current.triggerAttackRelease(Frequency(midi, 'midi').toNote(), '8n');
  }, []);

  return { playNote, ready };
}
