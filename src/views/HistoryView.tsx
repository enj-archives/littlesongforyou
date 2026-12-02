import { useMemo } from 'react';
import { Dedication, NavTab } from '../types';
import { DedicationCard } from '../components/DedicationCard';

interface HistoryViewProps {
  dedications: Dedication[];
  playingId: string | null;
  elapsedSec: number;
  durationSec: number;
  onTogglePlay: (dedication: Dedication) => void;
  onOpenDetail: (dedication: Dedication) => void;
  onNavigate: (tab: NavTab) => void;
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function HistoryView({
  dedications,
  playingId,
  elapsedSec,
  durationSec,
  onTogglePlay,
  onOpenDetail,
  onNavigate,
}: HistoryViewProps) {
  const recentSent = useMemo(() => {
    const cutoff = Date.now() - SEVEN_DAYS_MS;
    return dedications
      .filter((item) => item.createdAtMs >= cutoff)
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [dedications]);

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="flex flex-col gap-4 border-b border-[#E6E4DF] pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-[#5E5D59]">
            Sent History · Last 7 Days
          </p>
          <h1 className="mt-2 font-editorial text-3xl font-semibold tracking-tight text-[#141413] sm:text-4xl">
            Your Recent Sent Messages
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5E5D59]">
            View the song dedications you have published over the past 7 days.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('submit')}
          className="inline-flex items-center justify-center rounded-lg bg-[#1E3A8A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#172E6E] transition-colors whitespace-nowrap shrink-0 self-start md:self-auto cursor-pointer"
        >
          Send a Song
        </button>
      </div>

      {/* Non-editable & General Public Information Notice */}
      <div className="mt-6 rounded-xl border border-[#E6E4DF] bg-white p-5">
        <h2 className="text-sm font-semibold text-[#141413]">
          Public Notes &amp; Permanent Submissions
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[#5E5D59]">
          Because LittleSongForYou works without user logins or accounts, sent messages
          are permanent and <strong className="font-medium text-[#141413]">cannot be edited</strong>{' '}
          once published. We prefer sharing general, public-friendly information only, so please
          avoid posting private addresses, phone numbers, or sensitive personal details.
        </p>
      </div>

      <div className="mt-6 flex items-center justify-between text-xs text-[#5E5D59]">
        <span className="font-mono tabular-nums">
          {recentSent.length} {recentSent.length === 1 ? 'message' : 'messages'} sent in
          the last 7 days
        </span>
      </div>

      {recentSent.length === 0 ? (
        <div className="mt-6 rounded-xl border border-[#E6E4DF] bg-white p-12 text-center">
          <h2 className="font-editorial text-xl font-semibold text-[#141413]">
            No messages sent in the last 7 days
          </h2>
          <p className="mt-2 mx-auto max-w-md text-sm text-[#5E5D59]">
            Any musical dedications you publish will appear here for 7 days so you can
            revisit or copy them easily.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('submit')}
            className="mt-5 rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#172E6E] cursor-pointer"
          >
            Send a Song
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {recentSent.map((dedication) => (
            <DedicationCard
              key={dedication.id}
              dedication={dedication}
              isPlaying={playingId === dedication.id}
              elapsedSec={playingId === dedication.id ? elapsedSec : 0}
              durationSec={playingId === dedication.id ? durationSec : 30}
              onTogglePlay={onTogglePlay}
              onOpenDetail={onOpenDetail}
            />
          ))}
        </div>
      )}
    </section>
  );
}
