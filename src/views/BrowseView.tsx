import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Dedication, MoodCategory, NavTab } from '../types';
import { DedicationCard } from '../components/DedicationCard';

interface BrowseViewProps {
  dedications: Dedication[];
  playingId: string | null;
  elapsedSec: number;
  onTogglePlay: (dedication: Dedication) => void;
  onOpenDetail: (dedication: Dedication) => void;
  onNavigate: (tab: NavTab) => void;
}

const MOOD_FILTERS: ('All' | MoodCategory)[] = [
  'All',
  'Nostalgic',
  'Grateful',
  'Hopeful',
  'Celebration',
];

export function BrowseView({
  dedications,
  playingId,
  elapsedSec,
  onTogglePlay,
  onOpenDetail,
  onNavigate,
}: BrowseViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMood, setSelectedMood] = useState<'All' | MoodCategory>('All');
  const [sortBy, setSortBy] = useState<'newest' | 'plays'>('newest');

  const filteredDedications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = dedications.filter((item) => {
      const matchesMood = selectedMood === 'All' || item.mood === selectedMood;
      const matchesQuery =
        !q ||
        item.recipient.toLowerCase().includes(q) ||
        item.sender.toLowerCase().includes(q) ||
        item.songTitle.toLowerCase().includes(q) ||
        item.artist.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q);
      return matchesMood && matchesQuery;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'plays') return b.plays - a.plays;
      return b.createdAtMs - a.createdAtMs;
    });
  }, [dedications, searchQuery, selectedMood, sortBy]);

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="flex flex-col gap-4 border-b border-[#E6E4DF] pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-[#5E5D59]">
            Archive Workspace · Local Preview &amp; Ready for Cloudflare D1
          </p>
          <h1 className="mt-2 font-editorial text-3xl font-semibold tracking-tight text-[#141413] sm:text-4xl">
            Browse Musical Dedications
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5E5D59]">
            Search by recipient name, track title, or mood. Any dedications you create in
            the Submit view appear here immediately.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('submit')}
          className="inline-flex items-center justify-center rounded-lg bg-[#1E3A8A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#172E6E] transition-colors whitespace-nowrap shrink-0 self-start md:self-auto cursor-pointer"
        >
          Write a Dedication
        </button>
      </div>

      {/* Interactive Search & Filter Toolbar */}
      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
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

        <div className="flex flex-wrap items-center gap-3">
          {/* Interactive Segmented Mood Filter Tabs */}
          <div
            role="group"
            aria-label="Filter by mood"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-[#EFECE6] p-1"
          >
            {MOOD_FILTERS.map((mood) => {
              const active = selectedMood === mood;
              return (
                <button
                  key={mood}
                  type="button"
                  onClick={() => setSelectedMood(mood)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white text-[#141413] shadow-xs'
                      : 'text-[#5E5D59] hover:text-[#141413]'
                  }`}
                >
                  {mood}
                </button>
              );
            })}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'plays')}
            aria-label="Sort dedications"
            className="rounded-lg border border-[#DCD9D0] bg-white px-3 py-2 text-xs font-medium text-[#141413] focus:border-[#1E3A8A] focus:outline-none cursor-pointer"
          >
            <option value="newest">Sort: Newest</option>
            <option value="plays">Sort: Most Played</option>
          </select>
        </div>
      </div>

      {/* Results Count */}
      <div className="mt-5 flex items-center justify-between text-xs text-[#5E5D59]">
        <span className="font-mono tabular-nums">
          Showing {filteredDedications.length} of {dedications.length} dedications
        </span>
      </div>

      {/* Populated vs Empty State */}
      {filteredDedications.length === 0 ? (
        <div className="mt-6 rounded-xl border border-[#E6E4DF] bg-white p-12 text-center">
          <h2 className="font-editorial text-xl font-semibold text-[#141413]">
            No dedications match those filters
          </h2>
          <p className="mt-2 text-sm text-[#5E5D59]">
            Clear your search or switch back to all moods to explore the archive.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedMood('All');
            }}
            className="mt-5 rounded-lg border border-[#DCD9D0] bg-white px-4 py-2 text-xs font-semibold text-[#141413] hover:bg-[#F3F1EC] cursor-pointer"
          >
            Reset Filters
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
              onTogglePlay={onTogglePlay}
              onOpenDetail={onOpenDetail}
            />
          ))}
        </div>
      )}
    </section>
  );
}
