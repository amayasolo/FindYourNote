import Link from 'next/link';
import Image from 'next/image';
import Header from '../components/Header';

const FEATURES = [
  {
    href: '/vocal-coach',
    title: 'Vocal Coach',
    desc: 'Record up to 30 seconds of a vocal riff or run and get coaching feedback based on your singing style.',
    cta: 'Open Vocal Coach',
    btnClass: 'bg-brand-teal hover:bg-brand-teal-dark text-white',
  },
  {
    href: '/piano',
    title: 'Chord Finder',
    desc: 'Click notes on a virtual piano keyboard and instantly see every chord those notes could form.',
    cta: 'Open Chord Finder',
    btnClass: 'bg-brand-purple hover:bg-brand-purple-dark text-white',
  },
];

export default function Home() {
  return (
    <>
      <Header />
      <main className="max-w-3xl mx-auto px-4 py-16">
        {/* Hero */}
        <div className="text-center mb-14 flex flex-col items-center gap-4">
          <div className="w-24 h-24 flex items-center justify-center">
            <Image src="/fyn-logo.png" alt="FindYourNote" width={88} height={88} className="rounded-2xl object-contain" />
          </div>
          <h1 className="text-4xl font-bold text-slate-900">FindYourNote</h1>
          <p className="text-slate-500 text-lg max-w-md">
            Vocal analysis and chord discovery for singers and musicians.
          </p>
        </div>

        {/* Feature cards */}
        <div className="grid sm:grid-cols-2 gap-6">
          {FEATURES.map(({ href, title, desc, cta, btnClass }) => (
            <div
              key={href}
              className="rounded-2xl bg-white border border-slate-200 p-7 flex flex-col gap-4 hover:border-slate-300 hover:shadow-md transition-all"
            >
              <div>
                <h2 className="text-slate-900 font-semibold text-xl">{title}</h2>
                <p className="text-slate-500 text-sm mt-1 leading-relaxed">{desc}</p>
              </div>
              <Link
                href={href}
                className={`mt-auto inline-block text-center py-2.5 px-5 rounded-lg text-sm font-semibold transition-colors ${btnClass}`}
              >
                {cta}
              </Link>
            </div>
          ))}
        </div>
      </main>
    </>
  );
}
