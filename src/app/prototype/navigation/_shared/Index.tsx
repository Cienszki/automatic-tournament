// The index: one picture and one sentence per design. A server component outside any tournament.

import Image from 'next/image';
import Link from 'next/link';
import { DESIGNS } from '../_designs/registry';
import { BASE } from './places';

const KIND = { classic: 'Klasyczne', creative: 'Tylko w Docie' } as const;

export function Index() {
  return (
    <main className="min-h-screen bg-[#101114] text-white px-5 py-10 sm:px-10" style={{ fontFamily: 'ui-sans-serif, system-ui, sans-serif' }}>
      <div className="mx-auto max-w-6xl">
        <h1 className="text-3xl font-semibold" style={{ fontFamily: 'inherit' }}>Nawigacja turnieju</h1>
        {(['classic', 'creative'] as const).map((kind) => (
          <section key={kind} className="mt-10">
            <h2 className="text-sm text-white/60 border-b border-white/15 pb-2" style={{ fontFamily: 'inherit' }}>{KIND[kind]}</h2>
            <ul className="mt-5 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {DESIGNS.filter((d) => d.kind === kind).map((d) => (
                <li key={d.v}>
                  <Link href={`${BASE}?v=${d.v}&t=pdl-s2&s=season&u=guest`} prefetch={false} className="group block">
                    <span className="block aspect-video overflow-hidden bg-white/5">
                      {d.picture && <Image src={d.picture} alt="" className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]" sizes="(min-width:1024px) 380px, 90vw" />}
                    </span>
                    <span className="mt-3 block text-lg font-semibold group-hover:underline underline-offset-4">{d.name}</span>
                    <span className="block text-sm text-white/70">{d.sentence}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
