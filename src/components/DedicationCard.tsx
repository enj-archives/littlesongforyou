import { CardTone, Dedication } from '../types';
import { ArtworkImage } from './ArtworkImage';

interface DedicationCardProps {
  dedication: Dedication;
  onOpenDetail: (dedication: Dedication) => void;
}

const TONE_STYLES: Record<
  CardTone,
  {
    surface: string;
    footerBg: string;
    heading: string;
    body: string;
    muted: string;
    divider: string;
    spotifyColor: string;
  }
> = {
  ivory: {
    surface: 'bg-white border-[#E6E4DF] hover:border-[#C9C5BC]',
    footerBg: 'bg-[#FAF9F7]',
    heading: 'text-[#141413]',
    body: 'text-[#1F1E1C]',
    muted: 'text-[#6B6963]',
    divider: 'border-[#EEECE7]',
    spotifyColor: 'text-[#141413]',
  },
  mist: {
    surface: 'bg-[#F3F6FA] border-[#DCE3EE] hover:border-[#B9C7DB]',
    footerBg: 'bg-[#EBF0F7]',
    heading: 'text-[#101828]',
    body: 'text-[#1F2A3B]',
    muted: 'text-[#526075]',
    divider: 'border-[#DCE3EE]',
    spotifyColor: 'text-[#101828]',
  },
  linen: {
    surface: 'bg-[#F6F3EC] border-[#E5DEC9] hover:border-[#C9BE9F]',
    footerBg: 'bg-[#EFEAD9]',
    heading: 'text-[#1A1814]',
    body: 'text-[#28241E]',
    muted: 'text-[#665F54]',
    divider: 'border-[#E5DEC9]',
    spotifyColor: 'text-[#1A1814]',
  },
  obsidian: {
    surface: 'bg-[#171716] border-[#2C2C29] hover:border-[#44443F]',
    footerBg: 'bg-[#111110]',
    heading: 'text-[#FAF9F7]',
    body: 'text-[#EAE8E3]',
    muted: 'text-[#9B9890]',
    divider: 'border-[#2A2A27]',
    spotifyColor: 'text-[#FAF9F7]',
  },
};

function SpotifyLogo({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.503 17.306a.748.748 0 0 1-1.03.249c-2.82-1.723-6.37-2.113-10.551-1.158a.749.749 0 1 1-.334-1.461c4.576-1.046 8.5-.596 11.666 1.34a.75.75 0 0 1 .249 1.03zm1.469-3.268a.937.937 0 0 1-1.288.308c-3.228-1.984-8.15-2.559-11.969-1.4a.937.937 0 1 1-.544-1.793c4.362-1.324 9.784-.682 13.493 1.597a.937.937 0 0 1 .308 1.288zm.126-3.403C15.228 8.338 8.842 8.126 5.146 9.248a1.124 1.124 0 1 1-.652-2.152c4.243-1.288 11.296-1.039 15.752 1.606a1.124 1.124 0 0 1-1.148 1.933z" />
    </svg>
  );
}

export function DedicationCard({ dedication, onOpenDetail }: DedicationCardProps) {
  const styles = TONE_STYLES[dedication.tone];

  return (
    <article
      className={`flex flex-col justify-between overflow-hidden rounded-2xl border transition-colors duration-150 ${styles.surface}`}
    >
      {/* Top Keepsake Note Zone */}
      <button
        type="button"
        onClick={() => onOpenDetail(dedication)}
        className="flex flex-1 flex-col justify-between p-6 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1E3A8A]"
      >
        <div className="flex w-full items-baseline justify-between gap-3">
          <h3 className={`text-sm tracking-tight ${styles.muted}`}>
            To:{' '}
            <span className={`font-semibold ${styles.heading}`}>
              {dedication.recipient}
            </span>
          </h3>
          <span className={`text-xs shrink-0 ${styles.muted}`}>
            {dedication.createdAtLabel}
          </span>
        </div>

        <p
          className={`my-7 font-handwriting text-[28px] leading-[1.25] line-clamp-4 break-words ${styles.body}`}
        >
          {dedication.message}
        </p>

        <div className={`text-xs ${styles.muted}`}>
          <span>From {dedication.sender}</span>
        </div>
      </button>

      {/* Bottom Tinted Song Footer Strip (Song Title, Artist, Spotify Logo) */}
      <div
        className={`flex items-center justify-between gap-3.5 border-t px-5 py-4 ${styles.divider} ${styles.footerBg}`}
      >
        <button
          type="button"
          onClick={() => onOpenDetail(dedication)}
          className="flex min-w-0 flex-1 items-center gap-3.5 text-left cursor-pointer"
        >
          <ArtworkImage
            src={dedication.coverImage}
            alt={`${dedication.songTitle} cover artwork`}
            className="h-11 w-11 shrink-0 rounded-md object-cover"
          />

          <div className="min-w-0 flex-1">
            <p className={`truncate text-sm font-semibold ${styles.heading}`}>
              {dedication.songTitle}
            </p>
            <p className={`truncate text-xs ${styles.muted}`}>{dedication.artist}</p>
          </div>
        </button>

        {dedication.spotifyUrl ? (
          <a
            href={dedication.spotifyUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${dedication.songTitle} on Spotify`}
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-opacity hover:opacity-75 ${styles.spotifyColor}`}
          >
            <SpotifyLogo className="h-6 w-6" />
          </a>
        ) : (
          <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center ${styles.spotifyColor}`}>
            <SpotifyLogo className="h-6 w-6" />
          </span>
        )}
      </div>
    </article>
  );
}
