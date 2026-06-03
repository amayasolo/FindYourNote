import { CHORDS, CHORD_ROOT_NAMES } from './music';
import type { ChordDefinition } from './music';

export interface ChordMatch {
  root: string;
  chord: ChordDefinition;
  fullName: string;
  inversion: number;
  inversionLabel: string;
  /** Whether the root is grounded in the bass or is a high inversion. */
  confidence: 'high' | 'low';
}

export type HarmonicFunction =
  | 'dominant'
  | 'altered-dominant'
  | 'tonic-major'
  | 'tonic-minor'
  | 'ambiguous'
  | 'cluster';

export interface FunctionalAnalysis {
  likelyRoot: string;
  function: HarmonicFunction;
  /** Human-readable headline, e.g. "F Altered Dominant" */
  summary: string;
  /** Interval symbols in functional context, e.g. ["♭7", "9", "♯9", "11"] */
  tensions: string[];
  /** Note if a structurally important pitch is missing, e.g. "major 3rd likely omitted" */
  missingNote?: string;
}

// ── Chord matching ────────────────────────────────────────────────────────────

export function detectAllChords(midiNotes: number[]): ChordMatch[] {
  if (midiNotes.length < 2) return [];

  const pitchClasses = Array.from(new Set(midiNotes.map((m) => m % 12))).sort((a, b) => a - b);
  if (pitchClasses.length < 2) return [];

  // Bass note is the lowest MIDI pitch
  const bassPC = [...midiNotes].sort((a, b) => a - b)[0] % 12;

  const results: ChordMatch[] = [];

  for (const root of pitchClasses) {
    const intervals = pitchClasses.map((p) => (p - root + 12) % 12).sort((a, b) => a - b);

    for (const chord of CHORDS) {
      const chordPCs = Array.from(new Set(chord.intervals.map((i) => i % 12))).sort(
        (a, b) => a - b,
      );
      if (!arraysEqual(intervals, chordPCs)) continue;

      // Inversion = which chord tone is in the bass.
      // Old approach (pitchClasses.indexOf(root)) sorts by pitch class number, not musical position —
      // e.g. F7 with F in the bass reported "2nd inversion" because C(0) and Eb(3) sort before F(5).
      const bassIntervalFromRoot = (bassPC - root + 12) % 12;
      const inversion = chordPCs.indexOf(bassIntervalFromRoot);

      const rootIsBass = root === bassPC;
      const confidence: 'high' | 'low' =
        rootIsBass || (inversion === 1 && chord.intervals.length <= 4) ? 'high' : 'low';

      results.push({
        root: CHORD_ROOT_NAMES[root],
        chord,
        fullName: `${CHORD_ROOT_NAMES[root]} ${chord.name}`,
        inversion,
        inversionLabel: inversionName(inversion),
        confidence,
      });
    }
  }

  // High-confidence first, then root position, then simpler chords
  results.sort((a, b) => {
    if (a.confidence !== b.confidence) return a.confidence === 'high' ? -1 : 1;
    if (a.inversion !== b.inversion) return a.inversion - b.inversion;
    return a.chord.intervals.length - b.chord.intervals.length;
  });

  return results;
}

// ── Functional analysis ───────────────────────────────────────────────────────

/**
 * Analyzes the harmonic function of a set of MIDI notes using the bass note as
 * the likely root. Returns null for fewer than 3 distinct pitch classes.
 */
export function analyzeFunctionally(midiNotes: number[]): FunctionalAnalysis | null {
  if (midiNotes.length < 3) return null;

  const sorted = [...midiNotes].sort((a, b) => a - b);
  const bassPC = sorted[0] % 12;
  const rootName = CHORD_ROOT_NAMES[bassPC];

  const pcs = Array.from(new Set(midiNotes.map((m) => m % 12)));
  // Intervals from bass note
  const ivs = pcs.map((p) => (p - bassPC + 12) % 12).sort((a, b) => a - b);

  const has = (n: number) => ivs.includes(n);

  const minorSeventh = has(10);
  const majorSeventh = has(11);
  const majorThird   = has(4);
  const minorThird   = has(3);
  const perfectFifth = has(7);
  const dimFifth     = has(6);
  const augFifth     = has(8);

  // Chromatic / altered tension indicators
  const flatNine    = has(1);
  const naturalNine = has(2);
  // ♯9: definitive when BOTH M3 and m3 are present with b7 (two "thirds" = one is a tension)
  // Implied when 9 + m3 + b7 but no M3 — strong altered signal even if ambiguous
  const sharpNine        = has(3) && minorSeventh && majorThird;
  const sharpNineImplied = has(3) && minorSeventh && !majorThird && naturalNine;
  const naturalElev  = has(5);
  const sharpElev    = has(6);
  // b13: interval 8 is b13 when natural 5th (7) is also present, otherwise it's an aug5
  const flatThirteen = has(8) && has(7);
  const naturalThirt = has(9);

  const alteredTensionCount = [flatNine, sharpNine, sharpElev, flatThirteen].filter(Boolean).length;

  // ── Determine harmonic function ──
  let fn: HarmonicFunction;
  let missingNote: string | undefined;

  if (minorSeventh && majorThird) {
    fn = alteredTensionCount >= 1 || sharpNine ? 'altered-dominant' : 'dominant';
  } else if (minorSeventh && !majorThird && alteredTensionCount >= 1) {
    fn = 'altered-dominant';
    missingNote = `major 3rd (${CHORD_ROOT_NAMES[(bassPC + 4) % 12]}) likely omitted`;
  } else if ((majorThird || !minorThird) && (majorSeventh || !minorSeventh)) {
    fn = 'tonic-major';
  } else if (minorThird && (minorSeventh || majorSeventh || !has(10))) {
    fn = 'tonic-minor';
  } else if (pcs.length >= 6) {
    fn = 'cluster';
  } else {
    fn = 'ambiguous';
  }

  // ── Build tension list in functional context ──
  const tensions: string[] = [];

  if (fn === 'dominant' || fn === 'altered-dominant') {
    if (minorSeventh) tensions.push('♭7');
    if (perfectFifth) tensions.push('5');
    if (dimFifth)     tensions.push('♭5');
    if (augFifth)     tensions.push('♯5');
    if (flatNine)     tensions.push('♭9');
    if (naturalNine)  tensions.push('9');
    if (sharpNine || sharpNineImplied) tensions.push('♯9');
    if (naturalElev)  tensions.push('11');
    if (sharpElev)    tensions.push('♯11');
    if (flatThirteen) tensions.push('♭13');
    if (naturalThirt) tensions.push('13');
  } else if (fn === 'tonic-major') {
    if (majorSeventh)  tensions.push('maj7');
    else if (minorSeventh) tensions.push('♭7');
    if (naturalNine)   tensions.push('9');
    if (sharpElev)     tensions.push('♯11');
    if (naturalThirt)  tensions.push('13');
  } else if (fn === 'tonic-minor') {
    if (majorSeventh)  tensions.push('maj7');
    else if (minorSeventh) tensions.push('m7');
    if (naturalNine)   tensions.push('9');
    if (naturalElev)   tensions.push('11');
    if (naturalThirt)  tensions.push('13');
  } else {
    // cluster / ambiguous — just list intervals symbolically
    const SYM: Record<number, string> = {
      1: '♭9', 2: '9', 3: '♯9/m3', 4: '3', 5: '11', 6: '♯11/♭5',
      7: '5', 8: '♭13/♯5', 9: '13/dim7', 10: '♭7', 11: 'maj7',
    };
    ivs.filter((i) => i > 0).forEach((i) => {
      if (SYM[i]) tensions.push(SYM[i]);
    });
  }

  const LABEL: Record<HarmonicFunction, string> = {
    dominant: `${rootName} Dominant`,
    'altered-dominant': `${rootName} Altered Dominant`,
    'tonic-major': `${rootName} Major`,
    'tonic-minor': `${rootName} Minor`,
    ambiguous: `Ambiguous voicing on ${rootName}`,
    cluster: `Dense cluster on ${rootName}`,
  };

  return {
    likelyRoot: rootName,
    function: fn,
    summary: LABEL[fn],
    tensions,
    missingNote,
  };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function arraysEqual(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function inversionName(n: number): string {
  if (n === 0) return 'Root position';
  if (n === 1) return '1st inversion';
  if (n === 2) return '2nd inversion';
  if (n === 3) return '3rd inversion';
  return `${n}th inversion`;
}
