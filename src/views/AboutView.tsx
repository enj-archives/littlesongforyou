import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { NavTab } from '../types';

interface AboutViewProps {
  onNavigate: (tab: NavTab) => void;
}

const DEPLOY_STEPS = [
  {
    step: '01. Build & Push to GitHub',
    summary:
      'Commit your React code, .npmrc, wrangler.toml, and functions/ folder to GitHub. No Spotify Premium or Spotify Developer API keys are required.',
    command: 'npm run build',
  },
  {
    step: '02. Automatic 30s Spotify Previews on pages.dev',
    summary:
      'The included /functions/api/spotify-oembed.ts route runs serverless on Cloudflare Pages to fetch track title, artist, album art, and 30-second MP3 previews directly from Spotify links.',
    command: 'functions/api/spotify-oembed.ts',
  },
  {
    step: '03. Optional Direct CLI Deploy via Wrangler',
    summary:
      'If deploying from your terminal instead of GitHub auto-deploy, build first and deploy dist together with the /functions folder.',
    command: 'npx wrangler pages deploy dist --project-name=littlesongforyou',
  },
  {
    step: '04. Add Global Database Persistence with D1',
    summary:
      'When you are ready for visitors on different devices to share the same dedications and reusable song catalog, create a Cloudflare D1 database and bind it to /functions/api/dedications.ts.',
    command: 'npx wrangler d1 create littlesongforyou-db',
  },
];

export function AboutView({ onNavigate }: AboutViewProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleCopyCommand = async (cmd: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedIndex(idx);
      window.setTimeout(() => setCopiedIndex(null), 1800);
    } catch {
      setCopiedIndex(null);
    }
  };

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="border-b border-[#E6E4DF] pb-10">
        <p className="text-xs font-medium text-[#5E5D59]">
          About LittleSongForYou · Tribute &amp; Architecture
        </p>
        <h1 className="mt-2 font-editorial text-3xl font-semibold tracking-tight text-[#141413] sm:text-4xl [text-wrap:balance]">
          Built for My Child, and in Gratitude to the Original SendTheSong
        </h1>
        <div className="mt-5 space-y-4 text-base leading-relaxed text-[#2D2C2A]">
          <p>
            For two years, SendTheSong was a quiet refuge on the web—a place where people
            could pair a single song with an honest message for a friend, parent, partner,
            or someone they missed. When it went offline, those small musical letters left
            a real gap.
          </p>
          <p>
            LittleSongForYou rebuilds that spirit from the ground up with React, Spotify
            track links with 30-second audio previews (playable without logging in), and a
            community-built reusable song catalog hosted on Cloudflare Pages—dedicated to
            my child and to the original creator.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate('submit')}
            className="rounded-lg bg-[#1E3A8A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#172E6E] transition-colors cursor-pointer"
          >
            Send a Song
          </button>
          <button
            type="button"
            onClick={() => onNavigate('browse')}
            className="rounded-lg border border-[#DCD9D0] bg-white px-4 py-2.5 text-xs font-medium text-[#141413] hover:bg-[#F3F1EC] transition-colors cursor-pointer"
          >
            Browse Archive
          </button>
        </div>
      </div>

      <div className="pt-10">
        <h2 className="font-editorial text-2xl font-semibold tracking-tight text-[#141413]">
          Cloudflare Pages (pages.dev) Setup
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#5E5D59]">
          Zero Spotify Developer keys or Premium accounts needed—Cloudflare Pages serves
          both your React app and{' '}
          <span className="font-mono text-[#141413]">/functions/api/spotify-oembed</span>{' '}
          automatically.
        </p>

        <div className="mt-8 space-y-6">
          {DEPLOY_STEPS.map((item, idx) => (
            <div
              key={item.step}
              className="rounded-xl border border-[#E6E4DF] bg-white p-5 sm:p-6"
            >
              <h3 className="text-base font-semibold text-[#141413]">{item.step}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5E5D59]">{item.summary}</p>
              <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-[#E6E4DF] bg-[#FAF9F7] px-3.5 py-2.5">
                <code className="overflow-x-auto font-mono text-xs text-[#141413]">
                  {item.command}
                </code>
                <button
                  type="button"
                  onClick={() => handleCopyCommand(item.command, idx)}
                  aria-label={`Copy command for ${item.step}`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#DCD9D0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#141413] hover:bg-[#F3F1EC] cursor-pointer"
                >
                  {copiedIndex === idx ? (
                    <>
                      <Check className="h-3 w-3 text-[#16A34A]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
