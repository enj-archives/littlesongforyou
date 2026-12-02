import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { NavTab } from '../types';

interface AboutViewProps {
  onNavigate: (tab: NavTab) => void;
}

const DEPLOY_STEPS = [
  {
    step: '01. Prepare Your React & Vite Repository',
    summary:
      'Ensure your project builds into a static dist folder using Vite, then push your codebase to a GitHub or GitLab repository.',
    command: 'npm run build',
  },
  {
    step: '02. Connect to Cloudflare Pages',
    summary:
      'Open the Cloudflare Dashboard, go to Workers & Pages -> Create -> Pages -> Connect to Git, and select your repository.',
    command: 'Framework preset: Vite | Build command: npm run build | Output: dist',
  },
  {
    step: '03. Optional Direct CLI Deploy via Wrangler',
    summary:
      'If you prefer deploying straight from your terminal without Git integration, authenticate Wrangler and publish your dist directory.',
    command: 'npx wrangler pages deploy dist --project-name=littlesongforyou',
  },
  {
    step: '04. Add Persistence with Pages Functions & D1',
    summary:
      'Once your static pages.dev site is live, add a /functions/api/dedications.ts route bound to Cloudflare D1 so anyone can save and search dedications globally.',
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
      {/* Tribute & Dedication Story */}
      <div className="border-b border-[#E6E4DF] pb-10">
        <p className="text-xs font-medium text-[#5E5D59]">
          About This Revival · Tribute &amp; Architecture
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
            This project rebuilds that spirit from the ground up in React and Tailwind CSS,
            dedicated to my child and to the original creator who showed how simple
            software can carry deep human warmth.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate('submit')}
            className="rounded-lg bg-[#1E3A8A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#172E6E] transition-colors cursor-pointer"
          >
            Write the First Note
          </button>
          <button
            type="button"
            onClick={() => onNavigate('browse')}
            className="rounded-lg border border-[#DCD9D0] bg-white px-4 py-2.5 text-xs font-medium text-[#141413] hover:bg-[#F3F1EC] transition-colors cursor-pointer"
          >
            Explore Archive
          </button>
        </div>
      </div>

      {/* Cloudflare Pages (pages.dev) Deployment Blueprint */}
      <div className="pt-10">
        <h2 className="font-editorial text-2xl font-semibold tracking-tight text-[#141413]">
          Deploying This Site to Cloudflare Pages (pages.dev)
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#5E5D59]">
          This application uses client-side state routing (no server-side redirects needed),
          so it runs seamlessly as a static edge deployment on your{' '}
          <span className="font-mono text-[#141413]">*.pages.dev</span> subdomain.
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
