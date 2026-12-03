import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { NavTab } from '../types';

interface AboutViewProps {
  onNavigate: (tab: NavTab) => void;
}

const DEPLOY_STEPS = [
  {
    step: '01. Create a Cloudflare D1 Database',
    summary:
      'In Cloudflare Dashboard, go to Storage & Databases -> D1 SQL Database -> Create, and name it littlesongforyou-db.',
    command: 'npx wrangler d1 create littlesongforyou-db',
  },
  {
    step: '02. Create the Tables from schema.sql',
    summary:
      'Open the D1 Console tab in Cloudflare Dashboard and run the contents of schema.sql to create the dedications, songs, and feedback tables.',
    command: 'npx wrangler d1 execute littlesongforyou-db --remote --file=./schema.sql',
  },
  {
    step: '03. Bind D1 to Your Pages Project',
    summary:
      'Go to Workers & Pages -> littlesongforyou -> Settings -> Bindings -> Add -> D1 database, set Variable name to DB, and pick littlesongforyou-db.',
    command: 'Variable name: DB  |  D1 database: littlesongforyou-db',
  },
  {
    step: '04. View Entries & Feedback Individually',
    summary:
      'Open Storage & Databases -> D1 -> littlesongforyou-db -> Tables in Cloudflare Dashboard to inspect every row in dedications, songs, and feedback individually.',
    command: 'SELECT * FROM feedback ORDER BY created_at_ms DESC;',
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
          Dedicated to a Younger Self, Inspired by SendTheSong
        </h1>
        <div className="mt-5 space-y-4 text-base leading-relaxed text-[#2D2C2A]">
          <p>
            For two years, SendTheSong was a quiet refuge on the web, a place where people
            could pair a single song with an honest message for a friend, parent, partner,
            or someone they missed. When it went offline, those small musical letters left
            a real gap.
          </p>
          <p>
            LittleSongForYou is inspired by SendTheSong and rebuilt from the ground up
            with React, Spotify track links playable without logging in, and a
            community-built reusable song catalog hosted on Cloudflare Pages, dedicated
            to the creator&rsquo;s younger self and every quiet wish from the past.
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
          Collecting Submissions &amp; Feedback with Cloudflare D1
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#5E5D59]">
          This project includes{' '}
          <span className="font-mono text-[#141413]">/functions/api/dedications.ts</span>{' '}
          and <span className="font-mono text-[#141413]">/functions/api/feedback.ts</span>{' '}
          so you can store and view all entries individually in Cloudflare D1.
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
