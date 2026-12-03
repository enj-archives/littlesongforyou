import { FormEvent, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Dedication, NavTab } from '../types';
import { DedicationCard } from '../components/DedicationCard';

interface BrowseViewProps {
  dedications: Dedication[];
  onOpenDetail: (dedication: Dedication) => void;
  onNavigate: (tab: NavTab) => void;
}

type SearchField = 'all' | 'recipient' | 'sender' | 'song' | 'artist';

const SEARCH_FIELD_OPTIONS: { id: SearchField; label: string; placeholder: string }[] = [
  {
    id: 'all',
    label: 'All',
    placeholder: 'Type exact recipient, sender, song, or artist and press Enter...',
  },
  {
    id: 'recipient',
    label: 'Recipient',
    placeholder: 'Type exact recipient name and press Enter...',
  },
  {
    id: 'sender',
    label: 'Sender',
    placeholder: 'Type exact sender name and press Enter...',
  },
  {
    id: 'song',
    label: 'Song',
    placeholder: 'Type exact Spotify song title and press Enter...',
  },
  {
    id: 'artist',
    label: 'Artist',
    placeholder: 'Type exact song artist and press Enter...',
  },
];

export function BrowseView({
  dedications,
  onOpenDetail,
  onNavigate,
}: BrowseViewProps) {
  const [searchInput, setSearchInput] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [searchField, setSearchField] = useState<SearchField>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest'>('newest');

  const activeOption =
    SEARCH_FIELD_OPTIONS.find((opt) => opt.id === searchField) || SEARCH_FIELD_OPTIONS[0];

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmittedQuery(searchInput.trim());
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setSubmittedQuery('');
  };

  const filteredDedications = useMemo(() => {
    const q = submittedQuery.trim().toLowerCase();
    if (!q) return [];

    const list = dedications.filter((item) => {
      const recipientNormalized = item.recipient.trim().toLowerCase();
      const senderNormalized = item.sender.trim().toLowerCase();
      const hasNamedSender =
        senderNormalized !== '' && senderNormalized !== 'anonymous';
      const songNormalized = item.songTitle.trim().toLowerCase();
      const artistNormalized = item.artist.trim().toLowerCase();
      const messageNormalized = item.message.trim().toLowerCase();

      if (searchField === 'recipient') {
        return recipientNormalized === q;
      }
      if (searchField === 'sender') {
        return hasNamedSender && senderNormalized === q;
      }
      if (searchField === 'song') {
        return songNormalized === q;
      }
      if (searchField === 'artist') {
        return artistNormalized === q;
      }
      return (
        recipientNormalized === q ||
        (hasNamedSender && senderNormalized === q) ||
        songNormalized === q ||
        artistNormalized === q ||
        messageNormalized === q
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') return a.createdAtMs - b.createdAtMs;
      return b.createdAtMs - a.createdAtMs;
    });
  }, [dedications, submittedQuery, searchField, sortBy]);

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="flex flex-col gap-4 border-b border-[#E6E4DF] pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-[#5E5D59]">
            Dedication Archive · Search by Recipient, Sender, Song, or Artist
          </p>
          <h1 className="mt-2 font-editorial text-3xl font-semibold tracking-tight text-[#141413] sm:text-4xl">
            Browse Personal Messages
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5E5D59]">
            Look up a personal message by typing an exact recipient, sender, song title,
            or song artist and pressing Enter.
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

      {/* Search Bar & Field Options */}
      <div className="mt-6 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <form
            onSubmit={handleSearchSubmit}
            className="flex w-full gap-2 sm:max-w-xl"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A7872]" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => {
                  const next = e.target.value;
                  setSearchInput(next);
                  if (!next.trim()) {
                    setSubmittedQuery('');
                  }
                }}
                placeholder={activeOption.placeholder}
                aria-label="Search personal messages"
                className="w-full rounded-lg border border-[#DCD9D0] bg-white py-2.5 pl-9 pr-9 text-sm text-[#141413] placeholder:text-[#8A8882] focus:border-[#1E3A8A] focus:outline-none"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#7A7872] hover:text-[#141413] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="rounded-lg bg-[#141413] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2B2B28] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Search
            </button>
          </form>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest')}
            aria-label="Sort search results"
            className="rounded-lg border border-[#DCD9D0] bg-white px-3 py-2.5 text-xs font-medium text-[#141413] focus:border-[#1E3A8A] focus:outline-none self-start sm:self-auto cursor-pointer"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#5E5D59] mr-1">Search in:</span>
          {SEARCH_FIELD_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setSearchField(option.id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                searchField === option.id
                  ? 'border-[#1E3A8A] bg-[#EEF2FF] text-[#1E3A8A]'
                  : 'border-[#DCD9D0] bg-white text-[#5E5D59] hover:text-[#141413]'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results Area */}
      {dedications.length === 0 ? (
        <div className="mt-8 rounded-xl border border-[#E6E4DF] bg-white p-12 text-center">
          <h2 className="font-editorial text-xl font-semibold text-[#141413]">
            The archive is empty
          </h2>
          <p className="mt-2 mx-auto max-w-md text-sm text-[#5E5D59]">
            There are no sample songs here. Every dedication comes from senders sharing
            Spotify tracks with personal notes.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('submit')}
            className="mt-5 rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#172E6E] cursor-pointer"
          >
            Dedicate the First Song
          </button>
        </div>
      ) : !submittedQuery ? (
        <div className="mt-8 rounded-xl border border-[#E6E4DF] bg-white px-6 py-14 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[#E6E4DF] bg-[#FAF9F7] text-[#5E5D59]">
            <Search className="h-5 w-5" />
          </div>
          <h2 className="mt-4 font-editorial text-2xl font-semibold text-[#141413]">
            Search for a personal message
          </h2>
          <p className="mt-2 mx-auto max-w-md text-sm leading-relaxed text-[#5E5D59]">
            Choose <span className="font-medium text-[#141413]">Recipient</span>,{' '}
            <span className="font-medium text-[#141413]">Sender</span>,{' '}
            <span className="font-medium text-[#141413]">Song</span>, or{' '}
            <span className="font-medium text-[#141413]">Artist</span> above, enter the
            exact text, and press <span className="font-medium text-[#141413]">Enter</span>.
          </p>
          <p className="mt-4 font-mono text-xs tabular-nums text-[#7A7872]">
            {dedications.length} {dedications.length === 1 ? 'message' : 'messages'} in
            the archive
          </p>
        </div>
      ) : (
        <>
          <div className="mt-6 flex items-center justify-between text-xs text-[#5E5D59]">
            <span className="font-mono tabular-nums">
              Found {filteredDedications.length}{' '}
              {filteredDedications.length === 1 ? 'message' : 'messages'} matching &ldquo;
              {submittedQuery}&rdquo;
              {searchField !== 'all' ? ` in ${activeOption.label}` : ''}
            </span>
          </div>

          {filteredDedications.length === 0 ? (
            <div className="mt-6 rounded-xl border border-[#E6E4DF] bg-white p-12 text-center">
              <h2 className="font-editorial text-xl font-semibold text-[#141413]">
                No messages match &ldquo;{submittedQuery}&rdquo;
              </h2>
              <p className="mt-2 text-sm text-[#5E5D59]">
                Search matches your exact text (case-insensitive) and excludes Anonymous
                senders.
              </p>
              <button
                type="button"
                onClick={handleClearSearch}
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
                  onOpenDetail={onOpenDetail}
                />
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
