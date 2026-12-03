import { useState } from 'react';
import { ArrowLeft, Check, Copy, Repeat } from 'lucide-react';
import { Dedication, NavTab, SpotifyTrack } from '../types';
import { formatPhilippineDateTime, getDedicationShareUrl } from '../data/dedications';

interface SingleDedicationViewProps {
  dedication: Dedication | null;
  onReuseSong: (track: SpotifyTrack) => void;
  onNavigate: (tab: NavTab) => void;
}

export function SingleDedicationView({
  dedication,
  onReuseSong,
  onNavigate,
}: SingleDedicationViewProps) {
  const [copiedLink, setCopiedLink] = useState(false);

  if (!dedication) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 sm:px-6 text-center">
        <h1 className="font-editorial text-3xl font-semibold text-[#141413]">
          Dedication Not Found
        </h1>
        <p className="mt-3 text-sm text-[#5E5D59]">
          This personal message could not be found in the current archive.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('browse')}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#172E6E] cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Browse</span>
        </button>
      </section>
    );
  }

  const shareUrl = getDedicationShareUrl(dedication.id);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8 sm:py-12">
      <div className="mb-6 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onNavigate('browse')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E5D59] hover:text-[#141413] cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Browse</span>
        </button>

        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD9D0] bg-white px-3 py-1.5 text-xs font-medium text-[#141413] hover:bg-[#F3F1EC] cursor-pointer"
        >
          {copiedLink ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#16A34A]" />
              <span>Link Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy Link</span>
            </>
          )}
        </button>
      </div>

      {/* Centered Letter Card */}
      <article className="w-full rounded-2xl border border-[#E6E4DF] bg-white px-5 py-9 text-center sm:px-10 sm:py-12 lg:px-16">
        <h1 className="font-sans text-2xl font-medium tracking-tight text-[#141413] sm:text-3xl">
          Hello,{' '}
          <span className="font-handwriting text-4xl sm:text-5xl font-normal text-[#141413]">
            {dedication.recipient}
          </span>
        </h1>

        <p className="mx-auto mt-3 max-w-md text-sm sm:text-[15px] leading-relaxed text-[#5E5D59]">
          There&rsquo;s someone sending you a little song, and they dedicated this to you
          hoping you might like it :)
        </p>

        {/* Official Spotify Track Card */}
        {dedication.spotifyTrackId && (
          <div className="mx-auto mt-7 max-w-md">
            <iframe
              title={`${dedication.songTitle} by ${dedication.artist} on Spotify`}
              src={`https://open.spotify.com/embed/track/${dedication.spotifyTrackId}?utm_source=generator`}
              width="100%"
              height="152"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              className="rounded-xl border-0"
            />
          </div>
        )}

        {/* Attached Handwritten Note */}
        <div className="mt-9">
          <p className="text-sm font-medium text-[#4A4945]">
            Also, here&rsquo;s the note attached with it:
          </p>

          <p className="mx-auto mt-5 max-w-4xl font-handwriting text-[26px] sm:text-[28px] leading-[1.35] text-[#2D2C2A] whitespace-pre-line break-words">
            {dedication.message}
          </p>

          {dedication.sender && dedication.sender.toLowerCase() !== 'anonymous' && (
            <p className="mt-4 font-handwriting text-2xl text-[#5E5D59]">
              - {dedication.sender}
            </p>
          )}
        </div>

        {/* Exact Date & Time Sent in UTC+8 (Philippine Time) */}
        <p className="mt-9 text-xs text-[#6B6963]">
          Sent on {formatPhilippineDateTime(dedication.createdAtMs)}
        </p>

        {/* Dedicate This Song Action */}
        {dedication.spotifyTrackId && (
          <div className="mt-8 border-t border-[#EEECE7] pt-6">
            <button
              type="button"
              onClick={() =>
                onReuseSong({
                  id: dedication.spotifyTrackId,
                  title: dedication.songTitle,
                  artist: dedication.artist,
                  coverImage: dedication.coverImage,
                  previewUrl: dedication.previewUrl,
                  spotifyUrl: dedication.spotifyUrl,
                })
              }
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A8A] hover:underline cursor-pointer"
            >
              <Repeat className="h-3.5 w-3.5" />
              <span>Send this song to someone else</span>
            </button>
          </div>
        )}
      </article>
    </section>
  );
}
