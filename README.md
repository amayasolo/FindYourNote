# FindYourNote

As a musician and computer scientist, I wanted to build something that sits at the intersection of both. This is a tool for singers and pianists who want to practice smarter — not just a theory reference, but something that actually listens and responds.

FindYourNote has two core features: a vocal run analyzer powered by Claude AI, and a chord finder built on a rule-based harmonic engine. Both came out of real frustrations I had while learning and practicing.

---

## Vocal Coach

Record up to 30 seconds of a vocal run and get focused coaching feedback. Before you record, you pick your style — Classical, R&B/Soul, Jazz, Gospel, Country, or Alternative — so the AI analyzes your run in the right context. A jazz run and a gospel run are completely different things, and the feedback reflects that.

The pitch detection runs entirely in your browser using the Web Audio API, so your audio never leaves your device. Only the extracted note data gets sent to the model. The recording is discarded immediately after analysis.

## Chord Finder

Click notes on a virtual piano and see every chord those notes could form, including voicing information. The detection engine doesn't just return the first match — it runs a full analysis and surfaces all valid chord interpretations, ranked by how well the voicing fits each label.

For complex or ambiguous voicings (like an altered dominant with a missing third), the app returns a functional analysis instead of forcing a misleading chord name. It'll tell you what the notes imply harmonically rather than calling something "C Minor 11th in 4th inversion" when that's not really what you played.

The chord catalog is generated dynamically from a rule-based engine rather than a hardcoded lookup table. Chord types are built from quality formulas, extension stacking, alteration rules, and omission logic — so adding new chord types means updating the rules, not a list.

---

## Tech Stack

Built with Next.js 14 (App Router), Tailwind CSS v4, and TypeScript. Piano audio uses Tone.js with the Salamander Grand Piano samples. Vocal analysis runs through the Anthropic SDK using Claude Haiku.

---

## Getting Started

Clone the repo and install dependencies:

```bash
npm install
```

Create a `.env.local` file at the project root (you can copy `.env.local.example`):

```
ANTHROPIC_API_KEY=sk-ant-...
```

Then run the dev server:

```bash
npm run dev
```

The app runs on [localhost:3000](http://localhost:3000). The chord finder works without an API key. The vocal coach requires one.

---

## Project Structure

```
src/
  app/                        Next.js App Router pages and API routes
  components/
    piano/                    Piano keyboard and chord display
    vocal/                    Recorder, waveform, and analysis output
  lib/
    music.ts                  Rule-based chord engine (buildChord, specToName, catalog)
    detection.ts              Chord matching and functional analysis
  hooks/
    useAudio.ts               Tone.js piano sampler
```

---

Happy Playing!

A'maya Solomon
