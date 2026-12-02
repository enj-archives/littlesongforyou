import { FormEvent, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { CardTone, Dedication, MoodCategory, NavTab } from '../types';
import { COVER_IMAGES } from '../data/dedications';
import { DedicationCard } from '../components/DedicationCard';

interface SubmitViewProps {
  onAddDedication: (dedication: Dedication) => void;
  onNavigate: (tab: NavTab) => void;
}

const COVER_OPTIONS = [
  { id: 'goldenHour', label: 'Afternoon Guitar', src: COVER_IMAGES.goldenHour },
  { id: 'midnightEcho', label: 'Twilight Lake', src: COVER_IMAGES.midnightEcho },
  { id: 'cityRain', label: 'Night Rain', src: COVER_IMAGES.cityRain },
  { id: 'paperBoats', label: 'Paper Boat', src: COVER_IMAGES.paperBoats },
];

const TONE_OPTIONS: { id: CardTone; label: string }[] = [
  { id: 'ivory', label: 'Ivory Paper' },
  { id: 'mist', label: 'Slate Mist' },
  { id: 'linen', label: 'Warm Linen' },
  { id: 'obsidian', label: 'Night Vinyl' },
];

const MOOD_OPTIONS: MoodCategory[] = ['Hopeful', 'Nostalgic', 'Grateful', 'Celebration'];

export function SubmitView({ onAddDedication, onNavigate }: SubmitViewProps) {
  const [recipient, setRecipient] = useState('');
  const [sender, setSender] = useState('');
  const [songTitle, setSongTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [mood, setMood] = useState<MoodCategory>('Hopeful');
  const [tone, setTone] = useState<CardTone>('ivory');
  const [coverImage, setCoverImage] = useState(COVER_OPTIONS[0].src);
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedTitle, setSubmittedTitle] = useState<string | null>(null);

  const previewDedication: Dedication = {
    id: 'preview-draft',
    recipient: recipient.trim() || 'Someone Special',
    sender: sender.trim() || 'Anonymous',
    songTitle: songTitle.trim() || 'Your Chosen Track',
    artist: artist.trim() || 'Artist Name',
    message:
      message.trim() ||
      'Write the words you wish they could hear right as the chorus starts playing.',
    durationSec: 218,
    mood,
    tone,
    coverImage,
    createdAtLabel: 'Just now',
    createdAtMs: Date.now(),
    plays: 1,
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!recipient.trim() || !songTitle.trim() || !artist.trim() || !message.trim()) {
      setErrorMsg('Please fill in the recipient, song title, artist, and your message.');
      return;
    }

    const newEntry: Dedication = {
      id: `ded-${Date.now()}`,
      recipient: recipient.trim(),
      sender: sender.trim() || 'Anonymous',
      songTitle: songTitle.trim(),
      artist: artist.trim(),
      message: message.trim(),
      durationSec: 195 + Math.floor(Math.random() * 90),
      mood,
      tone,
      coverImage,
      createdAtLabel: 'Just now',
      createdAtMs: Date.now(),
      plays: 1,
    };

    onAddDedication(newEntry);
    setSubmittedTitle(newEntry.recipient);
    setErrorMsg('');
    setRecipient('');
    setSender('');
    setSongTitle('');
    setArtist('');
    setMessage('');
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="border-b border-[#E6E4DF] pb-8">
        <p className="text-xs font-medium text-[#5E5D59]">
          Composer Placeholder · Live Local Submission
        </p>
        <h1 className="mt-2 font-editorial text-3xl font-semibold tracking-tight text-[#141413] sm:text-4xl">
          Send a Musical Message
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5E5D59]">
          Compose a dedication card and preview how it will appear in the archive. Later,
          this form can post directly to a Cloudflare Pages Function backed by D1.
        </p>
      </div>

      {submittedTitle && (
        <div
          role="status"
          className="mt-6 flex flex-col gap-4 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#16A34A]" />
            <div>
              <p className="text-sm font-semibold text-[#14532D]">
                Dedication for {submittedTitle} published to your archive.
              </p>
              <p className="mt-0.5 text-xs text-[#166534]">
                It is now visible on the Home dashboard and searchable in Browse.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('browse')}
            className="rounded-lg bg-[#14532D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#166534] whitespace-nowrap shrink-0 cursor-pointer"
          >
            View in Browse
          </button>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left: Composer Form */}
        <form onSubmit={handleSubmit} className="space-y-5 lg:col-span-7">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#991B1B]"
            >
              {errorMsg}
            </div>
          )}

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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="song-input"
                className="block text-xs font-semibold text-[#141413]"
              >
                Song Title *
              </label>
              <input
                id="song-input"
                type="text"
                value={songTitle}
                onChange={(e) => setSongTitle(e.target.value)}
                maxLength={80}
                placeholder="e.g. Vienna"
                className="mt-1.5 w-full rounded-lg border border-[#DCD9D0] bg-white px-3.5 py-2.5 text-sm text-[#141413] placeholder:text-[#8A8882] focus:border-[#1E3A8A] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="artist-input"
                className="block text-xs font-semibold text-[#141413]"
              >
                Artist *
              </label>
              <input
                id="artist-input"
                type="text"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                maxLength={80}
                placeholder="e.g. Billy Joel"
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
                {message.length} / 280
              </span>
            </div>
            <textarea
              id="message-input"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={280}
              placeholder="Write the memory, wish, or thank-you that belongs with this song..."
              className="mt-1.5 w-full rounded-lg border border-[#DCD9D0] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#141413] placeholder:text-[#8A8882] focus:border-[#1E3A8A] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <span className="block text-xs font-semibold text-[#141413]">Mood</span>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {MOOD_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setMood(option)}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                      mood === option
                        ? 'border-[#1E3A8A] bg-[#EEF2FF] text-[#1E3A8A]'
                        : 'border-[#DCD9D0] bg-white text-[#5E5D59] hover:text-[#141413]'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#141413]">
                Card Paper Tone
              </span>
              <div className="mt-2 grid grid-cols-2 gap-2">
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
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#141413]">
              Cover Sleeve Artwork
            </span>
            <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {COVER_OPTIONS.map((cover) => (
                <button
                  key={cover.id}
                  type="button"
                  onClick={() => setCoverImage(cover.src)}
                  className={`flex flex-col items-center gap-1.5 rounded-lg border p-2 text-center transition-colors cursor-pointer ${
                    coverImage === cover.src
                      ? 'border-[#1E3A8A] bg-[#EEF2FF]'
                      : 'border-[#DCD9D0] bg-white hover:border-[#B6B2A8]'
                  }`}
                >
                  <img
                    src={cover.src}
                    alt={cover.label}
                    referrerPolicy="no-referrer"
                    className="h-14 w-full rounded object-cover"
                  />
                  <span className="text-[11px] font-medium text-[#141413]">
                    {cover.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="w-full sm:w-auto rounded-lg bg-[#1E3A8A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#172E6E] transition-colors cursor-pointer"
            >
              Publish Dedication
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
              isPlaying={false}
              elapsedSec={0}
              onTogglePlay={() => {}}
              onOpenDetail={() => {}}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
