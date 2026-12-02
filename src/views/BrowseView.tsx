import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Dedication, NavTab } from '../types';
import { DedicationCard } from '../components/DedicationCard';

interface BrowseViewProps {
  dedications: Dedication[];
  playingId: string | null;
  elapsedSec: number;
  durationSec: number;
  onTogglePlay: (dedication: Dedication) => void;
  onOpenDetail: (dedication: Dedication) => void;
  onNavigate: (tab: NavTab) => void;
}

export function BrowseView({
  dedications,
  playingId,
  elapsedSec,
  durationSec,
  onTogglePlay,
  onOpenDetail,
  onNavigate,
}: BrowseViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest'>('newest');

  const filteredDedications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? dedications.filter(
          (item) =>
            item.recipient.toLowerCase().includes(q) ||
            item.sender.toLowerCase().includes(q) ||
            item.songTitle.toLowerCase().includes(q) ||
            item.artist.toLowerCase().includes(q) ||
            item.message.toLowerCase().includes(q)
        )
      : dedications;

    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') return a.createdAtMs - b.createdAtMs;
      return b.createdAtMs - a.createdAtMs;
    });
  }, [dedications, searchQuery, sortBy]);

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="flex flex-col gap-4 border-b border-[#E6E4DF] pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-[#5E5D59]">
            Dedication Archive · Search by Name or Song
          </p>
          <h1 className="mt-2 font-editorial text-3xl font-semibold tracking-tight text-[#141413] sm:text-4xl">
            Browse Musical Dedications
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5E5D59]">
            Search for a recipient&rsquo;s name, sender, or Spotify song title to listen to
            their 30-second musical dedication.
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

      {/* Search & Sort Toolbar */}
      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A7872]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by recipient, sender, song, or artist..."
            aria-label="Search all musical dedications"
            className="w-full rounded-lg border border-[#DCD9D0] bg-white py-2.5 pl-9 pr-3 text-sm text-[#141413] placeholder:text-[#8A8882] focus:border-[#1E3A8A] focus:outline-none"
          />
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest')}
          aria-label="Sort dedications"
          className="rounded-lg border border-[#DCD9D0] bg-white px-3 py-2.5 text-xs font-medium text-[#141413] focus:border-[#1E3A8A] focus:outline-none self-start sm:self-auto cursor-pointer"
        >
          <option value="newest">Sort: Newest First</option>
          <option value="oldest">Sort: Oldest First</option>
        </select>
      </div>

      {/* Results Count */}
      <div className="mt-5 flex items-center justify-between text-xs text-[#5E5D59]">
        <span className="font-mono tabular-nums">
          Showing {filteredDedications.length} of {dedications.length} dedications
        </span>
      </div>

      {/* Empty vs Populated States */}
      {dedications.length === 0 ? (
        <div className="mt-6 rounded-xl border border-[#E6E4DF] bg-white p-12 text-center">
          <h2 className="font-editorial text-xl font-semibold text-[#141413]">
            The archive is empty
          </h2>
          <p className="mt-2 mx-auto max-w-md text-sm text-[#5E5D59]">
            There are no sample songs here—every dedication comes from senders adding real
            Spotify links with 30-second audio previews.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('submit')}
            className="mt-5 rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#172E6E] cursor-pointer"
          >
            Dedicate the First Song
          </button>
        </div>
      ) : filteredDedications.length === 0 ? (
        <div className="mt-6 rounded-xl border border-[#E6E4DF] bg-white p-12 text-center">
          <h2 className="font-editorial text-xl font-semibold text-[#141413]">
            No dedications match &ldquo;{searchQuery}&rdquo;
          </h2>
          <p className="mt-2 text-sm text-[#5E5D59]">
            Try a different recipient name, artist, or song title.
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="mt-5 rounded-lg border border-[#DCD9D0] bg-white px-4 py-2 text-xs font-semibold text-[#141413] hover:bg-[#F3F1EC] cursor-pointer"
          >
            Clear Search
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredDedications.map((dedication) => (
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
