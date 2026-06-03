export type NoteName = 'C' | 'C#' | 'D' | 'D#' | 'E' | 'F' | 'F#' | 'G' | 'G#' | 'A' | 'A#' | 'B';

export interface Note {
  midi: number;
  name: NoteName;
  octave: number;
  isBlack: boolean;
}

// Kept for detection compatibility
export interface ChordDefinition {
  name: string;
  intervals: number[];
}

// ── Chord spec types ──────────────────────────────────────────────────────────

export type ChordQuality = 'major' | 'minor' | 'dominant' | 'diminished' | 'augmented';
export type ChordAlteration = 'b5' | '#5' | 'b9' | '#9' | '#11' | 'b13';
export type ChordOmission = '3' | '5' | '9' | '11';

export interface ChordSpec {
  quality: ChordQuality;
  suspension?: 2 | 4;
  /** Which 7th to add. Absent = no 7th. */
  seventh?: 'major' | 'minor' | 'diminished';
  /** Adds a major 6th (9 semitones). */
  sixth?: boolean;
  /** Specific extensions to stack. Each is added individually. */
  extensions?: (9 | 11 | 13)[];
  alterations?: ChordAlteration[];
  omissions?: ChordOmission[];
  /** Override the display name (used for special chords like quartal). */
  displayName?: string;
}

// ── Interval tables ───────────────────────────────────────────────────────────

const TRIAD_INTERVALS: Record<ChordQuality, { third: number; fifth: number }> = {
  major:      { third: 4, fifth: 7 },
  minor:      { third: 3, fifth: 7 },
  dominant:   { third: 4, fifth: 7 },
  diminished: { third: 3, fifth: 6 },
  augmented:  { third: 4, fifth: 8 },
};

const SEVENTH_SEMITONES: Record<string, number> = {
  major: 11, minor: 10, diminished: 9,
};

const EXTENSION_SEMITONES: Record<number, number> = {
  9: 14, 11: 17, 13: 21,
};

const ALTERATION_RULES: Record<ChordAlteration, { removes: number[]; adds: number }> = {
  'b5':  { removes: [7, 8],    adds: 6  },
  '#5':  { removes: [7, 6],    adds: 8  },
  'b9':  { removes: [14, 15],  adds: 13 },
  '#9':  { removes: [14, 13],  adds: 15 },
  '#11': { removes: [17],      adds: 18 },
  'b13': { removes: [21, 20],  adds: 20 },
};

// ── Core engine ───────────────────────────────────────────────────────────────

export function buildChord(spec: ChordSpec): number[] {
  if ('intervals' in spec) return (spec as unknown as ChordDefinition).intervals; // escape hatch

  const { third, fifth } = TRIAD_INTERVALS[spec.quality];
  const tones = new Set<number>([0]);

  // Third or suspension (suspension replaces the third)
  if (spec.suspension === 2) tones.add(2);
  else if (spec.suspension === 4) tones.add(5);
  else tones.add(third);

  tones.add(fifth);

  if (spec.seventh) tones.add(SEVENTH_SEMITONES[spec.seventh]);
  if (spec.sixth) tones.add(9);

  for (const ext of spec.extensions ?? []) {
    tones.add(EXTENSION_SEMITONES[ext]);
  }

  for (const alt of spec.alterations ?? []) {
    const { removes, adds } = ALTERATION_RULES[alt];
    removes.forEach((r) => tones.delete(r));
    tones.add(adds);
  }

  // Omissions applied last
  if (spec.omissions?.includes('3')) [2, 3, 4, 5].forEach((v) => tones.delete(v));
  if (spec.omissions?.includes('5')) [6, 7, 8].forEach((v) => tones.delete(v));
  if (spec.omissions?.includes('9')) [13, 14, 15].forEach((v) => tones.delete(v));
  if (spec.omissions?.includes('11')) [17, 18].forEach((v) => tones.delete(v));

  return Array.from(tones).sort((a, b) => a - b);
}

// ── Naming engine ─────────────────────────────────────────────────────────────

const QUALITY_LABEL: Record<ChordQuality, string> = {
  major: 'Major', minor: 'Minor', dominant: 'Dominant',
  diminished: 'Diminished', augmented: 'Augmented',
};

function altSym(a: ChordAlteration): string {
  return a.replace('b', '♭').replace('#', '♯');
}

export function specToName(spec: ChordSpec): string {
  if (spec.displayName) return spec.displayName;

  const { quality: Q, seventh, sixth, suspension,
    extensions: ext = [], alterations: alts = [], omissions: omit = [] } = spec;

  const maxExt = ext.length ? Math.max(...ext) : 0;
  const prefix = QUALITY_LABEL[Q];

  function no5(): string { return omit.includes('5') ? ' (no 5)' : ''; }

  function thirteenthSuffix(): string {
    const m: string[] = [];
    if (omit.includes('5')) m.push('no 5');
    if (!ext.includes(9)  || omit.includes('9'))  m.push('no 9');
    if (!ext.includes(11) || omit.includes('11')) m.push('no 11');
    return m.length ? ` (${m.join(', ')})` : '';
  }

  function eleventhSuffix(): string {
    const m: string[] = [];
    if (omit.includes('5')) m.push('no 5');
    if (!ext.includes(9)  || omit.includes('9'))  m.push('no 9');
    return m.length ? ` (${m.join(', ')})` : '';
  }

  // ── Sus chords ──
  if (suspension) {
    const s = suspension;
    if (Q === 'major' && seventh === 'major') return `Major 7sus${s}`;
    if (seventh && maxExt >= 13) return `13sus${s}`;
    if (seventh && maxExt >= 9)  return `9sus${s}`;
    if (seventh) return `7sus${s}`;
    return `Sus${s}`;
  }

  // ── Add chords (no 7th, no 6th) ──
  if (!seventh && !sixth) {
    if (ext.includes(11)) return `${Q === 'minor' ? 'Minor ' : ''}Add11`;
    if (ext.includes(9))  return `${Q === 'minor' ? 'Minor ' : ''}Add9`;
  }

  // ── 6th chords ──
  if (sixth && !seventh) {
    if (ext.includes(9)) return `${prefix} 6/9`;
    return `${prefix} 6th`;
  }

  // ── Major with alterations (Lydian family) ──
  if (Q === 'major' && seventh === 'major' && alts.length > 0) {
    const altPart = alts.map(altSym).join('');
    if (maxExt >= 13) return `Major 13${altPart}${no5()}`;
    if (maxExt >= 9)  return `Major 9${altPart}${no5()}`;
    return `Major 7${altPart}${no5()}`;
  }

  // ── Altered dominant — jazz shorthand, "Dominant" is implied ──
  if (Q === 'dominant' && alts.length > 0) {
    const ninthAltered      = alts.some((a) => a === 'b9' || a === '#9');
    const eleventhAltered   = alts.includes('#11');
    const thirteenthAltered = alts.includes('b13');
    const naturalExts = ext.filter((e) => {
      if (e === 9  && ninthAltered)      return false;
      if (e === 11 && eleventhAltered)   return false;
      if (e === 13 && thirteenthAltered) return false;
      return true;
    });
    const topNatural = naturalExts.length ? Math.max(...naturalExts) : 0;
    const num = seventh ? (topNatural || 7) : topNatural;
    const ALT_ORDER: Record<ChordAlteration, number> = {
      'b9': 0, '#9': 0, 'b5': 1, '#5': 1, '#11': 2, 'b13': 3,
    };
    const altPart = [...alts].sort((a, b) => ALT_ORDER[a] - ALT_ORDER[b]).map(altSym).join('');
    return `${num}${altPart}${no5()}`;
  }

  // ── Half-Dim family ──
  if (Q === 'minor' && seventh === 'minor' && alts.includes('b5')) {
    if (maxExt >= 9) return `Half-Dim 9th (ø9)`;
    return `Half-Dim 7th (ø7)${no5()}`;
  }

  // ── Minor-Major family ──
  if (Q === 'minor' && seventh === 'major') {
    if (maxExt >= 13) return `Minor-Major 13th${thirteenthSuffix()}`;
    if (maxExt >= 11) return `Minor-Major 11th${eleventhSuffix()}`;
    if (maxExt >= 9)  return `Minor-Major 9th${no5()}`;
    return `Minor-Major 7th${no5()}`;
  }

  // ── Augmented Major family ──
  if (Q === 'augmented' && seventh === 'major') {
    if (maxExt >= 9) return `Augmented Major 9th${no5()}`;
    return `Augmented Major 7th${no5()}`;
  }

  // ── Diminished 7th ──
  if (seventh === 'diminished' && Q === 'diminished') {
    return `Diminished 7th${no5()}`;
  }

  // ── Standard named chords ──
  if (!seventh && !maxExt) return prefix;

  if (maxExt >= 13) return `${prefix} 13th${thirteenthSuffix()}`;
  if (maxExt >= 11) return `${prefix} 11th${eleventhSuffix()}`;
  if (maxExt >= 9)  return `${prefix} 9th${no5()}`;
  if (seventh)      return `${prefix} 7th${no5()}`;

  return prefix;
}

// ── Catalog generator — all logic flows through buildChord + specToName ──────

interface CatalogEntry {
  spec: ChordSpec;
  name: string;
  intervals: number[];
}

// Default 7th for each quality
const DEFAULT_SEVENTH: Record<ChordQuality, 'major' | 'minor' | 'diminished'> = {
  major: 'major', minor: 'minor', dominant: 'minor',
  diminished: 'diminished', augmented: 'minor',
};

function generateChordCatalog(): CatalogEntry[] {
  const seen = new Set<string>();
  const catalog: CatalogEntry[] = [];

  function pcKey(intervals: number[]) {
    return Array.from(new Set(intervals.map((i) => i % 12))).sort((a, b) => a - b).join(',');
  }

  function add(...specs: ChordSpec[]) {
    for (const spec of specs) {
      const intervals = buildChord(spec);
      const key = pcKey(intervals);
      if (!seen.has(key)) {
        seen.add(key);
        catalog.push({ spec, name: specToName(spec), intervals });
      }
    }
  }

  // ── Two-note ──
  add({ quality: 'major', omissions: ['3'], displayName: 'Power (5th)' });

  // ── Triads ──
  add(
    { quality: 'major' },
    { quality: 'minor' },
    { quality: 'diminished' },
    { quality: 'augmented' },
    { quality: 'dominant', suspension: 2 },
    { quality: 'dominant', suspension: 4 },
  );

  // ── 6th & 6/9 ──
  for (const Q of ['major', 'minor'] as ChordQuality[]) {
    add(
      { quality: Q, sixth: true },
      { quality: Q, sixth: true, extensions: [9] },
    );
  }

  // ── Add chords ──
  for (const Q of ['major', 'minor'] as ChordQuality[]) {
    add(
      { quality: Q, extensions: [9] },
      { quality: Q, extensions: [11] },
    );
  }

  // ── Seventh chords ──
  for (const Q of ['major', 'minor', 'dominant', 'diminished', 'augmented'] as ChordQuality[]) {
    const s7 = DEFAULT_SEVENTH[Q];
    add({ quality: Q, seventh: s7 });

    // Sus variants for dominant
    if (Q === 'dominant') {
      add(
        { quality: Q, seventh: s7, suspension: 2 },
        { quality: Q, seventh: s7, suspension: 4 },
      );
    }

    // Major 7sus for major
    if (Q === 'major') {
      add(
        { quality: Q, seventh: 'major', suspension: 2 },
        { quality: Q, seventh: 'major', suspension: 4 },
      );
    }

    // No-5 shell voicing
    add({ quality: Q, seventh: s7, omissions: ['5'] });
  }

  // Minor-Major 7th and Augmented Major 7th
  add(
    { quality: 'minor', seventh: 'major' },
    { quality: 'augmented', seventh: 'major' },
    { quality: 'minor', seventh: 'major', omissions: ['5'] },
  );

  // Half-Dim
  add(
    { quality: 'minor', seventh: 'minor', alterations: ['b5'] },
  );

  // ── Ninth chords ──
  for (const Q of ['major', 'minor', 'dominant'] as ChordQuality[]) {
    const s7 = DEFAULT_SEVENTH[Q];
    add(
      { quality: Q, seventh: s7, extensions: [9] },
      { quality: Q, seventh: s7, extensions: [9], omissions: ['5'] },
    );
  }

  // Minor-Major 9th
  add(
    { quality: 'minor', seventh: 'major', extensions: [9] },
    { quality: 'minor', seventh: 'major', extensions: [9], omissions: ['5'] },
  );

  // Half-Dim 9th
  add({ quality: 'minor', seventh: 'minor', alterations: ['b5'], extensions: [9] });

  // 9sus4
  add({ quality: 'dominant', seventh: 'minor', suspension: 4, extensions: [9] });

  // ── Eleventh chords ──
  for (const Q of ['major', 'minor', 'dominant'] as ChordQuality[]) {
    const s7 = DEFAULT_SEVENTH[Q];
    add(
      { quality: Q, seventh: s7, extensions: [9, 11] },
      { quality: Q, seventh: s7, extensions: [9, 11], omissions: ['5'] },
    );
  }

  add({ quality: 'minor', seventh: 'major', extensions: [9, 11] });

  // ── Thirteenth chords ──
  for (const Q of ['major', 'minor', 'dominant'] as ChordQuality[]) {
    const s7 = DEFAULT_SEVENTH[Q];
    // Full 13th
    add({ quality: Q, seventh: s7, extensions: [9, 11, 13] });
    // No 5
    add({ quality: Q, seventh: s7, extensions: [9, 11, 13], omissions: ['5'] });
    // No 5, no 11
    add({ quality: Q, seventh: s7, extensions: [9, 13], omissions: ['5'] });
    // No 9, no 11 (just 7 + 13)
    if (Q === 'dominant') {
      add({ quality: Q, seventh: s7, extensions: [13], omissions: ['9'] });
    }
  }

  // 13sus4
  add({ quality: 'dominant', seventh: 'minor', suspension: 4, extensions: [9, 13] });

  // ── Altered dominant (shorthand naming) ──
  const altSingle: ChordAlteration[] = ['b5', '#5', 'b9', '#9', '#11', 'b13'];
  const altPairs: [ChordAlteration, ChordAlteration][] = [
    ['b5', 'b9'], ['b5', '#9'], ['#5', 'b9'], ['#5', '#9'],
  ];

  for (const alt of altSingle) {
    add(
      { quality: 'dominant', seventh: 'minor', alterations: [alt] },
      { quality: 'dominant', seventh: 'minor', alterations: [alt], omissions: ['5'] },
    );
  }

  for (const [a, b] of altPairs) {
    add({ quality: 'dominant', seventh: 'minor', alterations: [a, b] });
  }

  // 9♭5, 9♯5
  add(
    { quality: 'dominant', seventh: 'minor', extensions: [9], alterations: ['b5'] },
    { quality: 'dominant', seventh: 'minor', extensions: [9], alterations: ['#5'] },
  );

  // 9♯11
  add({ quality: 'dominant', seventh: 'minor', extensions: [9, 11], alterations: ['#11'] });

  // 13♭9, 13♯9, 13♯11
  add(
    { quality: 'dominant', seventh: 'minor', extensions: [9, 11, 13], alterations: ['b9'] },
    { quality: 'dominant', seventh: 'minor', extensions: [9, 11, 13], alterations: ['#9'] },
    { quality: 'dominant', seventh: 'minor', extensions: [9, 11, 13], alterations: ['#11'] },
  );

  // ── Lydian (major #11 family) ──
  add(
    { quality: 'major', seventh: 'major', alterations: ['#11'] },
    { quality: 'major', seventh: 'major', extensions: [9], alterations: ['#11'] },
    { quality: 'major', seventh: 'major', extensions: [9, 11, 13], alterations: ['#11'] },
    { quality: 'major', seventh: 'major', alterations: ['#11'], omissions: ['5'] },
  );

  // ── Quartal / special voicings ──
  add(
    {
      displayName: 'Quartal (4ths)',
      quality: 'dominant', seventh: 'minor', suspension: 4, omissions: ['5'],
    },
    {
      displayName: 'Quartal (4ths, 4-note)',
      quality: 'dominant', seventh: 'minor', suspension: 4, extensions: [9], omissions: ['5'],
    },
    {
      displayName: 'So What (quartal 5)',
      quality: 'dominant', seventh: 'minor', suspension: 4, extensions: [9, 11], omissions: ['5'],
    },
  );

  return catalog;
}

// Pre-computed catalog — generated once from the rule engine
export const CHORD_CATALOG = generateChordCatalog();

// CHORDS kept for external compatibility — derived from catalog
export const CHORDS: ChordDefinition[] = CHORD_CATALOG.map((e) => ({
  name: e.name,
  intervals: e.intervals,
}));

// ── Note utilities ────────────────────────────────────────────────────────────

export const NOTE_NAMES: NoteName[] = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const CHORD_ROOT_NAMES: string[] = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

const BLACK_KEYS = new Set<NoteName>(['C#', 'D#', 'F#', 'G#', 'A#']);

export function buildPianoKeys(startMidi = 48, endMidi = 84): Note[] {
  const keys: Note[] = [];
  for (let midi = startMidi; midi <= endMidi; midi++) {
    const noteIndex = (midi - 12) % 12;
    const name = NOTE_NAMES[noteIndex];
    const octave = Math.floor((midi - 12) / 12);
    keys.push({ midi, name, octave, isBlack: BLACK_KEYS.has(name) });
  }
  return keys;
}

export const PIANO_KEYS = buildPianoKeys(48, 84);

export function noteLabel(note: Note): string {
  return `${note.name}${note.octave}`;
}

export function freqToMidi(freq: number): number {
  return Math.round(69 + 12 * Math.log2(freq / 440));
}

export function midiToNoteName(midi: number): string {
  const noteIndex = (midi - 12) % 12;
  const octave = Math.floor((midi - 12) / 12);
  return NOTE_NAMES[noteIndex] + octave;
}
