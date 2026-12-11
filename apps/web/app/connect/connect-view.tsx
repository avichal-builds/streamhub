'use client';

import Link from 'next/link';
import { type MouseEvent, useEffect, useRef, useState } from 'react';
import { Reveal } from '@/components/home/reveal';
import { AUTHOR } from '@/lib/author';

const ROLES = [
  'a Senior Magento developer.',
  'an AI engineer for eCommerce.',
  'the maker of AviStream.',
];
const SKILLS = [
  'Magento 2',
  'Adobe Commerce',
  'Hyvä',
  'PHP',
  'AI agents',
  'LLMs',
  'Python',
  'Git',
  'TypeScript',
  'NestJS',
  'Next.js',
  'Prisma',
  'PostgreSQL',
  'Tailwind CSS',
];
const STATS = [
  { to: 5, suffix: '+', label: 'years building Magento stores' },
  { to: 100, suffix: '+', label: 'automated tests in AviStream' },
  { to: 0, prefix: '₹', label: 'AviStream hosting bill' },
  { to: 4636, label: 'episodes in its biggest show' },
];
const SERVICES = [
  [
    'Magento and Adobe Commerce',
    'Audits, performance work and architecture advice for B2B, B2C, multi-store and Enterprise shops.',
  ],
  [
    'AI agents and chatbots',
    'Assistants for online stores that answer from the catalogue, orders and support tickets.',
  ],
  [
    'LLMs inside Magento',
    'Connecting language models to Magento through its APIs, catalogue and orders.',
  ],
  ['Custom development', 'Hyvä storefronts and integrations such as payments, SAP and Channable.'],
] as const;
const JOURNEY = [
  ['2026 – now', 'Magento & AI Consultant', 'Sprinix Technolabs'],
  ['2023 – now', 'Senior Magento Developer', 'Sprinix Technolabs, Lucknow'],
  ['2022 – 2025', 'BCA, Computer Programming', 'Indira Gandhi National Open University'],
  ['2019 – 2022', 'B.Com', 'Dr. Ram Manohar Lohia Awadh University'],
] as const;
const HABITS = [
  [
    'Original design',
    'Nothing copied. Every screen, the logo and the motion are drawn for AviStream.',
  ],
  ['Free first', 'No card and no paid service. If it cannot run free, it waits.'],
  ['Test everything', 'Each big feature gets tests before it goes live.'],
  ['Write it down', 'Decisions, runbooks and a progress log, so anyone can pick it up.'],
] as const;

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Types each phrase, holds it, deletes it, and moves to the next. */
function useTyped(phrases: readonly string[]): string {
  const [text, setText] = useState(phrases[0] ?? '');
  useEffect(() => {
    if (reduceMotion()) return;
    let phrase = 0;
    let length = 0;
    let deleting = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const full = phrases[phrase] ?? '';
      length += deleting ? -1 : 1;
      setText(full.slice(0, length));
      let wait = deleting ? 35 : 75;
      if (!deleting && length === full.length) {
        deleting = true;
        wait = 1700;
      } else if (deleting && length === 0) {
        deleting = false;
        phrase = (phrase + 1) % phrases.length;
        wait = 350;
      }
      timer = setTimeout(tick, wait);
    };
    setText('');
    timer = setTimeout(tick, 1100);
    return () => clearTimeout(timer);
  }, [phrases]);
  return text;
}

/** Counts up from zero the first time it is scrolled into view. */
function Counter({
  to,
  prefix = '',
  suffix = '',
}: {
  to: number;
  prefix?: string;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(0);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (reduceMotion()) {
      setValue(to);
      return;
    }
    const watcher = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      watcher.disconnect();
      const start = performance.now();
      const step = (now: number) => {
        const done = Math.min((now - start) / 1400, 1);
        setValue(Math.round(to * (1 - (1 - done) ** 3)));
        if (done < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    watcher.observe(node);
    return () => watcher.disconnect();
  }, [to]);
  return (
    <span ref={ref}>
      {prefix}
      {value.toLocaleString('en-IN')}
      {suffix}
    </span>
  );
}

/** A card that leans toward the pointer. */
function TiltCard({ title, text }: { title: string; text: string }) {
  const move = (event: MouseEvent<HTMLDivElement>) => {
    if (reduceMotion()) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    event.currentTarget.style.setProperty('--ry', `${x * 12}deg`);
    event.currentTarget.style.setProperty('--rx', `${-y * 12}deg`);
  };
  const leave = (event: MouseEvent<HTMLDivElement>) => {
    event.currentTarget.style.setProperty('--ry', '0deg');
    event.currentTarget.style.setProperty('--rx', '0deg');
  };
  return (
    <div
      onMouseMove={move}
      onMouseLeave={leave}
      className="cn-tilt rounded-2xl border border-line bg-raised p-6"
    >
      <h3 className="text-xl font-bold">{title}</h3>
      <p className="mt-2 text-muted">{text}</p>
    </div>
  );
}

export function ConnectView() {
  const typed = useTyped(ROLES);
  const follow = (event: MouseEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--mx', `${event.clientX - box.left}px`);
    event.currentTarget.style.setProperty('--my', `${event.clientY - box.top}px`);
  };
  const words = AUTHOR.name.split(' ');
  // Where each word starts, so the letters keep rising one after another across words.
  const offsets = words.map((_, w) => words.slice(0, w).join(' ').length + w);
  return (
    <div>
      <header
        onMouseMove={follow}
        className="cn-hero gutter flex min-h-[78dvh] flex-col justify-center py-16"
      >
        <span className="cn-orb a" aria-hidden="true" />
        <span className="cn-orb b" aria-hidden="true" />
        <p className="enter text-lg text-muted">Hi, I’m</p>
        <h1 className="display text-6xl leading-[1.02] md:text-8xl" aria-label={AUTHOR.name}>
          <span aria-hidden="true" className="cn-gradient">
            {words.map((word, w) => (
              <span key={w} className="mr-[0.28em] inline-block whitespace-nowrap last:mr-0">
                {[...word].map((letter, i) => (
                  <span
                    key={i}
                    className="cn-letter"
                    style={{ ['--i' as string]: offsets[w]! + i }}
                  >
                    {letter}
                  </span>
                ))}
              </span>
            ))}
          </span>
        </h1>
        <p className="mt-4 min-h-[2.5rem] text-2xl md:text-4xl">
          <span className="text-muted">and I’m </span>
          <span aria-live="off">{typed}</span>
          <span className="cn-caret" aria-hidden="true" />
        </p>
        <div className="mt-9 flex flex-wrap gap-3">
          <a
            href={AUTHOR.linkedin}
            target="_blank"
            rel="noreferrer"
            className="cn-shimmer inline-flex h-12 items-center rounded-full bg-text px-7 font-semibold text-ink transition-transform hover:-translate-y-0.5"
          >
            Connect on LinkedIn
          </a>
          {AUTHOR.portfolio && (
            <a
              href={AUTHOR.portfolio}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-12 items-center rounded-full bg-raised px-7 font-semibold hover:bg-lifted"
            >
              See my portfolio
            </a>
          )}
          <Link
            href="/"
            className="inline-flex h-12 items-center rounded-full border border-line px-7 font-semibold hover:bg-raised"
          >
            Back to AviStream
          </Link>
        </div>
      </header>

      <div className="gutter max-w-5xl space-y-24 pb-8">
        <Reveal>
          <h2 className="display text-4xl md:text-5xl">About me</h2>
          <p className="mt-5 max-w-[62ch] text-xl leading-relaxed text-muted">
            I help eCommerce businesses build{' '}
            <span className="text-text">faster Magento stores</span> and add{' '}
            <span className="text-text">AI that actually sells</span>. I have shipped live stores
            across the UK, France and Europe, and today I advise teams on architecture, performance
            and integrations, and build AI agents connected to catalogue, orders and support.
          </p>
          <p className="mt-4 max-w-[62ch] text-xl leading-relaxed text-muted">
            Away from client work I make AviStream: songs, full movies, web series, TV serials and
            indie music in one free app, designed and built by me step by step.
          </p>
          <p className="mt-4 text-muted">
            📍 Lucknow, India · open for consulting and freelance work
          </p>
        </Reveal>

        <Reveal>
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {STATS.map((stat) => (
              <li key={stat.label} className="rounded-2xl border border-line bg-raised p-5">
                <b className="cn-gradient display block text-4xl md:text-5xl">
                  <Counter to={stat.to} prefix={stat.prefix} suffix={stat.suffix} />
                </b>
                <span className="mt-1 block text-sm text-muted">{stat.label}</span>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal>
          <h2 className="display text-4xl md:text-5xl">How I can help</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {SERVICES.map(([title, text]) => (
              <TiltCard key={title} title={title} text={text} />
            ))}
          </div>
        </Reveal>

        <Reveal>
          <h2 className="display text-4xl md:text-5xl">Built with</h2>
          <div className="cn-marquee mt-6" aria-label={`Built with ${SKILLS.join(', ')}`}>
            <div className="cn-track" aria-hidden="true">
              {[...SKILLS, ...SKILLS].map((skill, i) => (
                <span
                  key={i}
                  className="rounded-full border border-line bg-raised px-5 py-2.5 text-lg whitespace-nowrap"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        </Reveal>

        <Reveal>
          <h2 className="display text-4xl md:text-5xl">Journey</h2>
          <ol className="mt-6 space-y-5 border-l border-line pl-6">
            {JOURNEY.map(([when, what, where]) => (
              <li key={when + what} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute top-2 -left-[1.9rem] size-3 rounded-full bg-coral"
                />
                <p className="text-sm text-muted">{when}</p>
                <p className="text-xl font-semibold">{what}</p>
                <p className="text-muted">{where}</p>
              </li>
            ))}
          </ol>
        </Reveal>

        <Reveal>
          <h2 className="display text-4xl md:text-5xl">How I build AviStream</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {HABITS.map(([title, text]) => (
              <TiltCard key={title} title={title} text={text} />
            ))}
          </div>
        </Reveal>

        <Reveal className="rounded-3xl border border-line bg-raised p-8 text-center md:p-14">
          <h2 className="display text-4xl md:text-6xl">
            Let’s <span className="cn-gradient">connect</span>.
          </h2>
          <p className="mx-auto mt-4 max-w-[46ch] text-lg text-muted">
            Need a faster Magento store, an AI assistant for your shop, or want to build something
            together? Send me a message on LinkedIn or take a look at my portfolio.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a
              href={AUTHOR.linkedin}
              target="_blank"
              rel="noreferrer"
              className="cn-shimmer inline-flex h-12 items-center rounded-full bg-text px-8 font-semibold text-ink transition-transform hover:-translate-y-0.5"
            >
              Message me on LinkedIn
            </a>
            {AUTHOR.portfolio && (
              <a
                href={AUTHOR.portfolio}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-12 items-center rounded-full border border-line px-8 font-semibold transition-transform hover:-translate-y-0.5 hover:bg-lifted"
              >
                See my portfolio
              </a>
            )}
          </div>
        </Reveal>
      </div>
    </div>
  );
}
