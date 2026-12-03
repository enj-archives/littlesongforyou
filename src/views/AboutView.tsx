import { NavTab } from '../types';

interface AboutViewProps {
  onNavigate: (tab: NavTab) => void;
}

function SpotifyEmbed({ trackId, label }: { trackId: string; label: string }) {
  return (
    <div className="mx-auto my-7 max-w-md">
      <iframe
        title={label}
        src={`https://open.spotify.com/embed/track/${trackId}?utm_source=generator`}
        width="100%"
        height="152"
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        loading="lazy"
        className="rounded-xl border-0"
      />
    </div>
  );
}

export function AboutView({ onNavigate }: AboutViewProps) {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8 sm:py-14">
      <article className="w-full rounded-2xl border border-[#E6E4DF] bg-white px-5 py-9 sm:px-10 sm:py-12 lg:px-16">
        {/* Centered Title matching Single Message Card */}
        <h1 className="text-center font-sans text-2xl font-medium tracking-tight text-[#141413] sm:text-3xl">
          To:{' '}
          <span className="font-handwriting text-4xl sm:text-5xl font-normal text-[#141413]">
            Child Self
          </span>
        </h1>

        {/* Attached Photo */}
        <div className="mx-auto mt-7 max-w-2xl overflow-hidden rounded-xl border border-[#E6E4DF] bg-[#FAF9F7]">
          <img
            src="/assets/aistudio/Child_Self_f7ac0ed1.png"
            alt="To: My Child Self"
            className="w-full h-auto object-cover"
          />
        </div>

        {/* Song Intro Label below Image */}
        <p className="mx-auto mt-8 max-w-md text-center text-sm sm:text-[15px] leading-relaxed text-[#5E5D59]">
          Here&rsquo;s a little song dedicated to you, hoping you might like it :)
        </p>

        {/* Opening Song */}
        <SpotifyEmbed
          trackId="0u6tOw7Uc117gt9TukcD90"
          label="Opening dedicated Spotify track"
        />

        {/* Note Intro Label right below Opening Song */}
        <p className="mt-8 mb-6 text-center text-sm font-medium text-[#4A4945]">
          Also, here&rsquo;s the note attached with it:
        </p>

        {/* Letter Content in Card Font (Reenie Beanie) */}
        <div className="mx-auto max-w-4xl font-handwriting text-[25px] sm:text-[27px] leading-[1.35] text-[#2D2C2A]">
          <p>
            First of all, I want to thank the owner of SendTheSong for building that
            website. When I discovered it was shutting down (guilty that I was still
            hoping there would be a message for me there, but nope lol), it really hit
            me. Still, I am deeply grateful they put the site up in the first place,
            because it gave me a quiet space to pile up my unsaid thoughts for someone.
            I wanted to tell them that I liked them, and that site became where all
            those feelings went, hoping the one I meant it for would read them someday.
          </p>

          <p className="mt-5">
            For two years, I uploaded messages there, especially for four people I fell
            for. Some stories ended painfully, while others closed peacefully. More
            importantly, each of them left me with valuable life lessons, and for every
            one of them, I dedicated a song that still reminds me of those past
            memories.
          </p>

          <SpotifyEmbed
            trackId="4aD5i2sgbsAbSubI8cnr2p"
            label="First dedicated Spotify track"
          />

          <p>
            The first taught me how to be open with one another. They showed me how love
            works and helped me learn how to connect with people even as an introvert.
          </p>

          <SpotifyEmbed
            trackId="0zdu3eVfd6iRip1pcTy7eO"
            label="Second dedicated Spotify track"
          />

          <p>
            Another helped me stay close to my peers and stand up for myself. They kept
            me persevering whenever I felt down and showed me more of how the world
            works.
          </p>

          <SpotifyEmbed
            trackId="0Ry7SX1UERpxkf2T0bQ3Rx"
            label="Third dedicated Spotify track"
          />

          <p>
            Someone else inspired me to strive harder academically. They made me realize
            that taking initiative takes time to master, and that is okay. They pushed
            me to be a good role model for others and taught me how to keep myself away
            from negativity.
          </p>

          <SpotifyEmbed
            trackId="23GZMUl9aJvSmb2QpBS55j"
            label="Fourth dedicated Spotify track"
          />

          <p>
            And finally, one person showed me that volunteerism is a wonderful thing.
            Through them, I learned that whenever I start working in the industry one
            day, I must love my job and learn to carry on even when things sometimes
            feel beyond my capabilities.
          </p>

          <p className="mt-6">
            Looking back, all of it made me realize how easily I get attached to someone
            because I do not want to feel insignificant. Maybe it was because I always
            thought they were the ones who could fully understand who I am. I viewed them
            as empathetic, selfless, caring, and genuine friends I wanted to keep
            forever, yet I know some chapters end while others simply continue on a
            different path in life.
          </p>

          <p className="mt-5">
            To my child self: if you had only endured all that belittling and pressure,
            you might have had the confidence you wanted. If you had only understood that
            making mistakes is okay, you would have had the chance to try anything you
            dreamed of without hesitating. Still, it is okay. Your present self is doing
            okay now, at least, and I hope he finally ends up with someone who is truly
            for him. I am doing all of this for you. I never want to bring down the
            enthusiasm and happiness you carried; I want all of it to turn into
            something bigger and positive.
          </p>

          <p className="mt-5">
            That is why I created LittleSongForYou. Deeply inspired by SendTheSong, I
            built this space because I resonate with others who want to rant and leave
            their messages here, and for anyone who needs a safe place when they are
            not ready yet to say things directly to that someone, or to their family and
            friends. I hope that everyone who leaves a message here has a good day, and
            may happiness be with them always.
          </p>

          <p className="mt-6 text-[28px] sm:text-[30px] text-[#141413]">- enj</p>
        </div>

        {/* Navigation Actions */}
        <div className="mt-10 flex flex-wrap justify-center gap-3 border-t border-[#EEECE7] pt-6">
          <button
            type="button"
            onClick={() => onNavigate('submit')}
            className="rounded-lg bg-[#1E3A8A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#172E6E] transition-colors cursor-pointer"
          >
            Send a Song
          </button>
          <button
            type="button"
            onClick={() => onNavigate('browse')}
            className="rounded-lg border border-[#DCD9D0] bg-white px-4 py-2.5 text-xs font-medium text-[#141413] hover:bg-[#F3F1EC] transition-colors cursor-pointer"
          >
            Browse Personal Messages
          </button>
        </div>
      </article>
    </section>
  );
}
