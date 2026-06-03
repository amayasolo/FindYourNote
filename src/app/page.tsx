import Link from 'next/link';
import Header from '../components/Header';

export default function Home() {
  return (
    <>
      <Header />
      <main className="min-h-[calc(100vh-57px)] max-w-5xl mx-auto px-6 flex flex-col items-center justify-center text-center gap-16 py-12">

        <div className="flex flex-col items-center gap-3">
          <p className="text-xs tracking-widest uppercase text-slate-400 font-medium">FindYourNote</p>
          <h1 className="text-4xl font-bold text-slate-900 leading-tight">
            Built for the way musicians actually practice.
          </h1>
        </div>

        <div className="grid sm:grid-cols-2 gap-5 w-full max-w-3xl text-left">
          <Link
            href="/vocal-coach"
            className="group rounded-xl bg-white border border-brand-teal/40 p-8 flex flex-col gap-5 hover:border-brand-teal hover:shadow-sm transition-all"
          >
            <p className="text-xs text-slate-400 font-mono">FindYourRun</p>
            <h2 className="text-slate-900 font-semibold text-2xl -mt-3">Vocal Coach</h2>
            <p className="text-slate-500 text-sm leading-relaxed">
              Record up to 15 seconds. Choose your style (R&B, gospel, jazz, classical) and get coaching that fits the tradition you&apos;re working in.
            </p>
            <span className="mt-auto text-sm font-semibold text-brand-teal group-hover:underline underline-offset-4">
              Start recording →
            </span>
          </Link>

          <Link
            href="/piano"
            className="group rounded-xl bg-white border border-brand-purple/40 p-8 flex flex-col gap-5 hover:border-brand-purple hover:shadow-sm transition-all"
          >
            <p className="text-xs text-slate-400 font-mono">FindYourChord</p>
            <h2 className="text-slate-900 font-semibold text-2xl -mt-3">Chord Finder</h2>
            <p className="text-slate-500 text-sm leading-relaxed">
              Click keys on a virtual piano and see every chord those notes could form, including voicings, inversions, and altered dominants.
            </p>
            <span className="mt-auto text-sm font-semibold text-brand-purple group-hover:underline underline-offset-4">
              Open piano →
            </span>
          </Link>
        </div>

      </main>
    </>
  );
}
