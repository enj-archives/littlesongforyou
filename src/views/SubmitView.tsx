import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Check, CheckCircle2, Copy, Link2, Loader2, Pause, Play, Search, X } from 'lucide-react';
import { CardTone, Dedication, NavTab, SpotifyTrack } from '../types';
import { extractSpotifyTrackId } from '../data/dedications';
import { ArtworkImage } from '../components/ArtworkImage';
import { DedicationCard } from '../components/DedicationCard';
import { TurnstileWidget } from '../components/TurnstileWidget';

interface SubmitViewProps {
  songCatalog: SpotifyTrack[];
  preselectedTrack: SpotifyTrack | null;
  turnstileSiteKey: string;
  onClearPreselectedTrack: () => void;
  onAddDedication: (
    dedication: Dedication,
    track: SpotifyTrack,
    turnstileToken?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onNavigate: (tab: NavTab) => void;
}

const TONE_OPTIONS: { id: CardTone; label: string }[] = [
  { id: 'ivory', label: 'Ivory Paper' },
  { id: 'mist', label: 'Slate Mist' },
  { id: 'linen', label: 'Warm Linen' },
  { id: 'obsidian', label: 'Night Vinyl' },
];

export function SubmitView({
  songCatalog,
  preselectedTrack,
  turnstileSiteKey,
  onClearPreselectedTrack,
  onAddDedication,
  onNavigate,
}: SubmitViewProps) {
  const [spotifyLinkInput, setSpotifyLinkInput] = useState('');
  const [linkLoading, setLinkLoading] = useState(false);
  const [linkError, setLinkError] = useState('');

  const [catalogQuery, setCatalogQuery] = useState('');
  const [selectedTrack, setSelectedTrack] = useState<SpotifyTrack | null>(preselectedTrack);
  const [previewPlayingUrl, setPreviewPlayingUrl] = useState<string | null>(null);
  const [previewAudio, setPreviewAudio] = useState<HTMLAudioElement | null>(null);

  const [recipient, setRecipient] = useState('');
  const [sender, setSender] = useState('');
  const [tone, setTone] = useState<CardTone>('ivory');
  const [message, setMessage] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const errorAnchorRef = useRef<HTMLDivElement>(null);
  const [submittedEntry, setSubmittedEntry] = useState<{
    id: string;
    recipient: string;
  } | null>(null);
  const [copiedNewLink, setCopiedNewLink] = useState(false);

  const isPreviewOrDev =
    typeof window !== 'undefined' &&
    (import.meta.env.DEV ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1' ||
      window.location.hostname.includes('run.app'));
  const effectiveTurnstileKey =
    turnstileSiteKey || (isPreviewOrDev ? '1x00000000000000000000AA' : '');

  const handleCopySubmittedLink = async (id: string) => {
    const shareUrl = `${window.location.origin}/#song/${id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedNewLink(true);
      window.setTimeout(() => setCopiedNewLink(false), 2000);
    } catch {
      setCopiedNewLink(false);
    }
  };

  useEffect(() => {
    if (preselectedTrack) {
      setSelectedTrack(preselectedTrack);
      onClearPreselectedTrack();
    }
  }, [preselectedTrack, onClearPreselectedTrack]);

  useEffect(() => {
    return () => {
      if (previewAudio) {
        previewAudio.pause();
      }
    };
  }, [previewAudio]);

  const sortedCatalog = useMemo(
    () => [...songCatalog].sort((a, b) => (b.usedCount ?? 1) - (a.usedCount ?? 1)),
    [songCatalog]
  );

  const filteredCatalog = useMemo(() => {
    const q = catalogQuery.trim().toLowerCase();
    if (!q) return sortedCatalog.slice(0, 5);
    return sortedCatalog.filter(
      (track) =>
        track.title.toLowerCase().includes(q) ||
        track.artist.toLowerCase().includes(q)
    );
  }, [sortedCatalog, catalogQuery]);

  const toggleSamplePreview = (url: string) => {
    if (!url) return;
    if (previewPlayingUrl === url && previewAudio) {
      previewAudio.pause();
      setPreviewPlayingUrl(null);
      return;
    }
    if (previewAudio) {
      previewAudio.pause();
    }
    const audio = new Audio(url);
    audio.onended = () => setPreviewPlayingUrl(null);
    audio.onerror = () => setPreviewPlayingUrl(null);
    void audio.play();
    setPreviewAudio(audio);
    setPreviewPlayingUrl(url);
  };

  const handleLoadSpotifyLink = async () => {
    setLinkError('');
    const trackId = extractSpotifyTrackId(spotifyLinkInput);
    if (!trackId) {
      setLinkError(
        'Paste a valid Spotify track link (for example: https://open.spotify.com/track/...).'
      );
      return;
    }

    setLinkLoading(true);
    try {
      const canonical = `https://open.spotify.com/track/${trackId}`;
      const res = await fetch(`/api/spotify-oembed?url=${encodeURIComponent(canonical)}`);
      const data = (await res.json()) as {
        id?: string;
        title?: string;
        artist?: string;
        coverImage?: string;
        previewUrl?: string;
        spotifyUrl?: string;
        error?: string;
      };

      if (!res.ok || data.error) {
        setLinkError(data.error || 'Could not load that Spotify track.');
        return;
      }

      const loaded: SpotifyTrack = {
        id: data.id || trackId,
        title: data.title || 'Spotify Track',
        artist: data.artist || 'Spotify Artist',
        coverImage: data.coverImage || '',
        previewUrl: data.previewUrl || '',
        spotifyUrl: data.spotifyUrl || canonical,
      };
      setSelectedTrack(loaded);
      setSpotifyLinkInput('');
    } catch {
      setLinkError('Unable to reach Spotify right now. Please check the link and retry.');
    } finally {
      setLinkLoading(false);
    }
  };

  const previewDedication: Dedication = {
    id: 'preview-draft',
    recipient: recipient.trim() || 'Someone Special',
    sender: sender.trim() || 'Anonymous',
    spotifyTrackId: selectedTrack?.id || '',
    spotifyUrl: selectedTrack?.spotifyUrl || '',
    previewUrl: selectedTrack?.previewUrl || '',
    songTitle: selectedTrack?.title || 'Select a Spotify Song',
    artist: selectedTrack?.artist || 'Paste a link or pick a shared song',
    coverImage: selectedTrack?.coverImage || '',
    message:
      message.trim() ||
      'Write the words you wish they could hear right as this track starts playing.',
    tone,
    createdAtLabel: 'Just now',
    createdAtMs: Date.now(),
  };

  const showValidationError = (msg: string) => {
    setErrorMsg(msg);
    window.requestAnimationFrame(() => {
      errorAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!selectedTrack) {
      showValidationError('Please load a Spotify track link or select a previously shared song.');
      return;
    }
    if (!recipient.trim() && !message.trim()) {
      showValidationError('Please enter the recipient name and your dedication message.');
      return;
    }
    if (!recipient.trim()) {
      showValidationError('Please enter the recipient name (To) before publishing.');
      return;
    }
    if (!message.trim()) {
      showValidationError('Please write your personal message before publishing.');
      return;
    }
    if (effectiveTurnstileKey && !turnstileToken) {
      showValidationError('Please complete the Cloudflare verification check before publishing.');
      return;
    }

    if (previewAudio) {
      previewAudio.pause();
      setPreviewPlayingUrl(null);
    }

    const newEntry: Dedication = {
      id: `ded-${Date.now()}`,
      recipient: recipient.trim(),
      sender: sender.trim() || 'Anonymous',
      spotifyTrackId: selectedTrack.id,
      spotifyUrl: selectedTrack.spotifyUrl,
      previewUrl: selectedTrack.previewUrl,
      songTitle: selectedTrack.title,
      artist: selectedTrack.artist,
      coverImage: selectedTrack.coverImage,
      message: message.trim(),
      tone,
      createdAtLabel: 'Just now',
      createdAtMs: Date.now(),
    };

    setSubmitting(true);
    const result = await onAddDedication(newEntry, selectedTrack, turnstileToken);
    setSubmitting(false);

    if (!result.ok) {
      setTurnstileToken('');
      setTurnstileReset((n) => n + 1);
      showValidationError(result.error || 'Could not publish dedication. Please retry.');
      return;
    }

    setSubmittedEntry({ id: newEntry.id, recipient: newEntry.recipient });
    setCopiedNewLink(false);
    setErrorMsg('');
    setRecipient('');
    setSender('');
    setMessage('');
    setSelectedTrack(null);
    setTurnstileToken('');
    setTurnstileReset((n) => n + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (submittedEntry) {
    const shareUrl = `${window.location.origin}/#song/${submittedEntry.id}`;
    return (
      <section className="mx-auto max-w-2xl px-4 py-14 sm:px-6 sm:py-20">
        <div
          role="status"
          className="rounded-2xl border border-[#E6E4DF] bg-white p-8 text-center sm:p-10"
        >
          <CheckCircle2 className="mx-auto h-10 w-10 text-[#16A34A]" />

          <h1 className="mt-4 font-editorial text-2xl font-semibold tracking-tight text-[#141413] sm:text-3xl">
            Your message was successfully published.
          </h1>
          <p className="mt-2 text-sm text-[#5E5D59]">
            It is now part of the archive for{' '}
            <span className="font-medium text-[#141413]">{submittedEntry.recipient}</span>.
            You can keep this link for yourself or revisit it anytime.
          </p>

          <div className="mt-6 flex items-center gap-2 rounded-lg border border-[#DCD9D0] bg-[#FAF9F7] px-3.5 py-2.5 text-left">
            <span className="flex-1 truncate font-mono text-xs text-[#141413]">
              {shareUrl}
            </span>
            <button
              type="button"
              onClick={() => void handleCopySubmittedLink(submittedEntry.id)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#DCD9D0] bg-white px-3 py-1.5 text-xs font-semibold text-[#141413] hover:bg-[#F3F1EC] cursor-pointer"
            >
              {copiedNewLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Link</span>
                </>
              )}
            </button>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="rounded-lg border border-[#DCD9D0] bg-white px-5 py-2.5 text-xs font-semibold text-[#141413] hover:bg-[#F3F1EC] whitespace-nowrap cursor-pointer"
            >
              View History
            </button>
            <a
              href={`/#song/${submittedEntry.id}`}
              className="rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#172E6E] whitespace-nowrap cursor-pointer"
            >
              View Your Message
            </a>
          </div>

          <div className="mt-6 border-t border-[#EEECE7] pt-5">
            <button
              type="button"
              onClick={() => setSubmittedEntry(null)}
              className="text-xs font-medium text-[#5E5D59] hover:text-[#141413] hover:underline cursor-pointer"
            >
              Send another personal message
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="border-b border-[#E6E4DF] pb-8">
        <p className="text-xs font-medium text-[#5E5D59]">
          Spotify Link &amp; Shared Song Catalog · No Login Needed
        </p>
        <h1 className="mt-2 font-editorial text-3xl font-semibold tracking-tight text-[#141413] sm:text-4xl">
          Send a Personal Message
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5E5D59]">
          Paste any Spotify track link to load the song, or search songs already added by
          previous senders.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left: Spotify Picker + Composer Form */}
        <form onSubmit={handleSubmit} className="space-y-6 lg:col-span-7">
          <div ref={errorAnchorRef} className="scroll-mt-24">
            {errorMsg && (
              <div
                role="alert"
                aria-live="assertive"
                className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#991B1B]"
              >
                {errorMsg}
              </div>
            )}
          </div>

          {/* Step 1: Pick a Spotify Song */}
          <div className="rounded-xl border border-[#E6E4DF] bg-white p-5 space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#141413]">
                1. Choose Your Spotify Song *
              </span>
              {selectedTrack && (
                <button
                  type="button"
                  onClick={() => {
                    if (previewAudio) {
                      previewAudio.pause();
                      setPreviewPlayingUrl(null);
                    }
                    setSelectedTrack(null);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#5E5D59] hover:text-[#141413] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Change Song</span>
                </button>
              )}
            </div>

            {selectedTrack ? (
              <div className="flex items-center gap-3.5 rounded-lg border border-[#E6E4DF] bg-[#FAF9F7] p-3">
                <ArtworkImage
                  src={selectedTrack.coverImage}
                  alt={`${selectedTrack.title} album cover`}
                  className="h-12 w-12 shrink-0 rounded-md object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#141413]">
                    {selectedTrack.title}
                  </p>
                  <p className="truncate text-xs text-[#5E5D59]">
                    {selectedTrack.artist}
                  </p>
                </div>
                {selectedTrack.previewUrl && (
                  <button
                    type="button"
                    onClick={() => toggleSamplePreview(selectedTrack.previewUrl)}
                    aria-label={
                      previewPlayingUrl === selectedTrack.previewUrl
                        ? 'Pause song'
                        : 'Play song'
                    }
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#141413] text-white hover:bg-[#2B2B28] cursor-pointer"
                  >
                    {previewPlayingUrl === selectedTrack.previewUrl ? (
                      <Pause className="h-3.5 w-3.5" />
                    ) : (
                      <Play className="h-3.5 w-3.5 translate-x-[1px]" />
                    )}
                  </button>
                )}
              </div>
            ) : (
              <>
                {/* Paste Spotify Link */}
                <div>
                  <label
                    htmlFor="spotify-link-input"
                    className="block text-xs font-medium text-[#5E5D59]"
                  >
                    Paste a Spotify song link (from Spotify &rarr; Share &rarr; Copy Song Link)
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <div className="relative flex-1">
                      <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A7872]" />
                      <input
                        id="spotify-link-input"
                        type="url"
                        value={spotifyLinkInput}
                        onChange={(e) => setSpotifyLinkInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void handleLoadSpotifyLink();
                          }
                        }}
                        placeholder="https://open.spotify.com/track/..."
                        className="w-full rounded-lg border border-[#DCD9D0] bg-white py-2.5 pl-9 pr-3 text-sm text-[#141413] placeholder:text-[#8A8882] focus:border-[#1E3A8A] focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleLoadSpotifyLink()}
                      disabled={linkLoading}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#141413] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2B2B28] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {linkLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      <span>Load Song</span>
                    </button>
                  </div>
                  {linkError && (
                    <p className="mt-1.5 text-xs font-medium text-[#991B1B]">{linkError}</p>
                  )}
                </div>

                {/* Search Previously Used Spotify Songs */}
                <div className="border-t border-[#EEECE7] pt-4">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="shared-catalog-search"
                      className="block text-xs font-medium text-[#5E5D59]"
                    >
                      {catalogQuery.trim()
                        ? 'Matching shared Spotify songs'
                        : 'Or pick from the Top 5 most used Spotify songs'}
                    </label>
                    <span className="font-mono text-[11px] tabular-nums text-[#5E5D59]">
                      {catalogQuery.trim()
                        ? `${filteredCatalog.length} found`
                        : `Top ${Math.min(5, songCatalog.length)} of ${songCatalog.length}`}
                    </span>
                  </div>

                  {songCatalog.length === 0 ? (
                    <p className="mt-2 rounded-lg border border-[#EEECE7] bg-[#FAF9F7] px-3 py-2.5 text-xs text-[#5E5D59]">
                      No shared songs yet. Paste a Spotify track link above. Once you
                      publish, that song becomes searchable here for everyone else.
                    </p>
                  ) : (
                    <>
                      <div className="relative mt-2">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A7872]" />
                        <input
                          id="shared-catalog-search"
                          type="search"
                          value={catalogQuery}
                          onChange={(e) => setCatalogQuery(e.target.value)}
                          placeholder="Search shared songs by title or artist..."
                          className="w-full rounded-lg border border-[#DCD9D0] bg-white py-2 pl-9 pr-3 text-sm text-[#141413] placeholder:text-[#8A8882] focus:border-[#1E3A8A] focus:outline-none"
                        />
                      </div>

                      {filteredCatalog.length === 0 ? (
                        <p className="mt-2 text-xs text-[#5E5D59]">
                          No shared songs match &ldquo;{catalogQuery}&rdquo;. You can
                          paste its Spotify link above to add it!
                        </p>
                      ) : (
                        <ul className="mt-2.5 max-h-56 divide-y divide-[#EEECE7] overflow-y-auto rounded-lg border border-[#E6E4DF]">
                          {filteredCatalog.map((track) => (
                            <li
                              key={track.id}
                              className="flex items-center justify-between gap-3 p-2.5 hover:bg-[#FAF9F7]"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <ArtworkImage
                                  src={track.coverImage}
                                  alt={`${track.title} cover`}
                                  className="h-10 w-10 shrink-0 rounded object-cover"
                                />
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium text-[#141413]">
                                    {track.title}
                                  </p>
                                  <p className="truncate text-xs text-[#5E5D59]">
                                    {track.artist}
                                    {track.usedCount
                                      ? ` · Used ${track.usedCount} ${
                                          track.usedCount === 1 ? 'time' : 'times'
                                        }`
                                      : ''}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                {track.previewUrl && (
                                  <button
                                    type="button"
                                    onClick={() => toggleSamplePreview(track.previewUrl)}
                                    aria-label={`Play ${track.title}`}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#DCD9D0] bg-white text-[#141413] hover:bg-[#F3F1EC] cursor-pointer"
                                  >
                                    {previewPlayingUrl === track.previewUrl ? (
                                      <Pause className="h-3.5 w-3.5" />
                                    ) : (
                                      <Play className="h-3.5 w-3.5 translate-x-[1px]" />
                                    )}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (previewAudio) {
                                      previewAudio.pause();
                                      setPreviewPlayingUrl(null);
                                    }
                                    setSelectedTrack(track);
                                  }}
                                  className="rounded-md bg-[#1E3A8A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#172E6E] whitespace-nowrap cursor-pointer"
                                >
                                  Use Song
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Step 2: Dedication Note Details */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="recipient-input"
                className="block text-xs font-semibold text-[#141413]"
              >
                To (Recipient Name) *
              </label>
              <input
                id="recipient-input"
                type="text"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                maxLength={60}
                placeholder="e.g. Leo, Mom, Elena"
                className="mt-1.5 w-full rounded-lg border border-[#DCD9D0] bg-white px-3.5 py-2.5 text-sm text-[#141413] placeholder:text-[#8A8882] focus:border-[#1E3A8A] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="sender-input"
                className="block text-xs font-semibold text-[#141413]"
              >
                From (Optional)
              </label>
              <input
                id="sender-input"
                type="text"
                value={sender}
                onChange={(e) => setSender(e.target.value)}
                maxLength={50}
                placeholder="Defaults to Anonymous"
                className="mt-1.5 w-full rounded-lg border border-[#DCD9D0] bg-white px-3.5 py-2.5 text-sm text-[#141413] placeholder:text-[#8A8882] focus:border-[#1E3A8A] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="message-input"
                className="block text-xs font-semibold text-[#141413]"
              >
                Your Message *
              </label>
              <span className="font-mono text-xs tabular-nums text-[#5E5D59]">
                {message.length.toLocaleString()} {message.length === 1 ? 'character' : 'characters'}
              </span>
            </div>
            <textarea
              id="message-input"
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write the memory, letter, wish, or thank-you that belongs with this song..."
              className="mt-1.5 w-full rounded-lg border border-[#DCD9D0] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#141413] placeholder:text-[#8A8882] focus:border-[#1E3A8A] focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#141413]">
              Card Paper Tone
            </span>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {TONE_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setTone(option.id)}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    tone === option.id
                      ? 'border-[#1E3A8A] bg-[#EEF2FF] text-[#1E3A8A]'
                      : 'border-[#DCD9D0] bg-white text-[#5E5D59] hover:text-[#141413]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[#5E5D59]">
            Messages are posted without logins and cannot be edited once published. Please
            keep notes general and public-friendly.
          </p>

          {effectiveTurnstileKey && (
            <div className="pt-1">
              <TurnstileWidget
                siteKey={effectiveTurnstileKey}
                resetSignal={turnstileReset}
                onVerify={(token) => setTurnstileToken(token)}
                onExpire={() => setTurnstileToken('')}
                onError={() => setTurnstileToken('')}
              />
            </div>
          )}

          <div className="pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#1E3A8A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#172E6E] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{submitting ? 'Publishing...' : 'Publish Dedication'}</span>
            </button>
          </div>
        </form>

        {/* Right: Live Preview */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <p className="mb-3 text-xs font-semibold text-[#5E5D59]">
              Live Card Preview
            </p>
            <DedicationCard
              dedication={previewDedication}
              onOpenDetail={() => {}}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
