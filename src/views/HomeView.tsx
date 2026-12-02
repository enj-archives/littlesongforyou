import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { Dedication, NavTab } from '../types';
import { HERO_IMAGE } from '../data/dedications';
import { ArtworkImage } from '../components/ArtworkImage';
import { DedicationCard } from '../components/DedicationCard';

interface HomeViewProps {
  dedications: Dedication[];
  sharedSongsCount: number;
  playingId: string | null;
  elapsedSec: number;
  durationSec: number;
  onTogglePlay: (dedication: Dedication) => void;
  onOpenDetail: (dedication: Dedication) => void;
  onNavigate: (tab: NavTab) => void;
}

export function HomeView({
  dedications,
  sharedSongsCount,
  playingId,
  elapsedSec,
  durationSec,
  onTogglePlay,
  onOpenDetail,
  onNavigate,
}: HomeViewProps) {
  const [quickQuery, setQuickQuery] = useState('');

  const visibleDedications = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    const list = q
      ? dedications.filter(
          (d) =>
            d.recipient.toLowerCase().includes(q) ||
            d.songTitle.toLowerCase().includes(q) ||
            d.artist.toLowerCase().includes(q)
        )
      : dedications;
    return list.slice(0, 4);
  }, [dedications, quickQuery]);

  return (
    <div>
      {/* Hero Split Section */}
      <section className="mx-auto max-w-6xl px-4 pt-10 pb-12 sm:px-6 lg:px-8 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#5E5D59]">
                A Revival Dedicated to My Child &amp; the Original SendTheSong
              </p>
              <h1 className="mt-4 font-editorial text-4xl font-semibold tracking-tight text-[#141413] sm:text-5xl leading-[1.1] [text-wrap:balance]">
                Send a song with the words you meant to say.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#4A4945]">
                Paste any Spotify song link—or pick from songs already shared here—to
                create a personal dedication with a 30-second audio preview anyone can
                listen to without logging in.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('submit')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#172E6E] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
              >
                <span>Send a Song</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('browse')}
                className="inline-flex items-center gap-2 rounded-lg border border-[#D8D5CD] bg-white px-5 py-3 text-sm font-medium text-[#141413] transition-colors duration-150 hover:bg-[#F3F1EC] whitespace-nowrap cursor-pointer"
              >
                <span>Browse Archive</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-64 overflow-hidden rounded-2xl border border-[#E6E4DF] bg-[#EFECE6] sm:h-80 lg:h-full lg:min-h-[360px]">
              <ArtworkImage
                src={HERO_IMAGE}
                alt="Vinyl record beside handwritten dedication letters and a brass pen"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column Summary Strip */}
      <section className="border-y border-[#E6E4DF] bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-2 divide-y divide-[#E6E4DF] sm:grid-cols-4 sm:divide-x sm:divide-y-0 px-4 sm:px-6 lg:px-8">
          <div className="py-5 pr-4">
            <p className="text-xs text-[#5E5D59]">Messages Shared</p>
            <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#141413]">
              {dedications.length}
            </p>
          </div>
          <div className="py-5 pl-4 sm:px-6">
            <p className="text-xs text-[#5E5D59]">Reusable Spotify Songs</p>
            <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#141413]">
              {sharedSongsCount}
            </p>
          </div>
          <div className="py-5 pr-4 sm:px-6">
            <p className="text-xs text-[#5E5D59]">Audio Playback</p>
            <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#141413]">
              30s Preview
            </p>
          </div>
          <div className="py-5 pl-4 sm:pl-6">
            <p className="text-xs text-[#5E5D59]">Spotify Login Required</p>
            <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#141413]">
              None
            </p>
          </div>
        </div>
      </section>

      {/* Recent Musical Messages Dashboard Section */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-editorial text-2xl font-semibold tracking-tight text-[#141413] sm:text-3xl">
              Recent Musical Messages
            </h2>
            <p className="mt-1.5 text-sm text-[#5E5D59]">
              Search by recipient name or listen to a 30-second song preview.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A7872]" />
              <input
                type="search"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Search recipient or song..."
                aria-label="Search recent musical messages"
                className="w-full rounded-lg border border-[#DCD9D0] bg-white py-2 pl-9 pr-3 text-sm text-[#141413] placeholder:text-[#8A8882] focus:border-[#1E3A8A] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="text-sm font-medium text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              View all
            </button>
          </div>
        </div>

        {dedications.length === 0 ? (
          <div className="mt-8 rounded-xl border border-[#E6E4DF] bg-white p-12 text-center">
            <h3 className="font-editorial text-xl font-semibold text-[#141413]">
              No song dedications yet
            </h3>
            <p className="mt-2 mx-auto max-w-md text-sm text-[#5E5D59]">
              Paste any Spotify song link to add the first track and write a personal
              musical message. Once added, anyone can search and reuse that song.
            </p>
            <div className="mt-6">
              <button
                type="button"
                onClick={() => onNavigate('submit')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#172E6E] cursor-pointer"
              >
                <span>Send the First Song</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : visibleDedications.length === 0 ? (
          <div className="mt-8 rounded-xl border border-[#E6E4DF] bg-white p-10 text-center">
            <p className="text-base font-medium text-[#141413]">
              No matching dedications found for &ldquo;{quickQuery}&rdquo;
            </p>
            <p className="mt-1 text-sm text-[#5E5D59]">
              Try searching a different name or compose a new song message.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setQuickQuery('')}
                className="rounded-lg border border-[#DCD9D0] bg-white px-4 py-2 text-xs font-semibold text-[#141413] hover:bg-[#F3F1EC] cursor-pointer"
              >
                Clear Search
              </button>
              <button
                type="button"
                onClick={() => onNavigate('submit')}
                className="rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#172E6E] cursor-pointer"
              >
                Send a Song
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {visibleDedications.map((dedication) => (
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

      {/* Editorial 3-Step Rhythm */}
      <section className="border-t border-[#E6E4DF] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="max-w-2xl">
            <h2 className="font-editorial text-2xl font-semibold tracking-tight text-[#141413] sm:text-3xl">
              How Every Song Becomes Reusable
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#5E5D59]">
              No Spotify login or API keys needed—every track added grows the shared song
              library.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
            <div className="border-t border-[#E6E4DF] pt-5">
              <h3 className="text-base font-semibold text-[#141413]">
                01. Paste a Spotify Track Link
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5E5D59]">
                Copy any song link from Spotify. LittleSongForYou automatically reads the
                song title, artist, album art, and 30-second MP3 preview.
              </p>
            </div>

            <div className="border-t border-[#E6E4DF] pt-5">
              <h3 className="text-base font-semibold text-[#141413]">
                02. Listen Without Logging In
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5E5D59]">
                Visitors and recipients can press Play right on any dedication card to
                hear the 30-second preview immediately—even without a Spotify account.
              </p>
            </div>

            <div className="border-t border-[#E6E4DF] pt-5">
              <h3 className="text-base font-semibold text-[#141413]">
                03. Search &amp; Reuse Shared Songs
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5E5D59]">
                Every Spotify song used in a dedication is saved to the searchable song
                catalog so future senders can find it by name and dedicate it too.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
