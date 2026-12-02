/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Dedication, NavTab, SpotifyTrack } from './types';
import {
  loadDedications,
  loadSongCatalog,
  saveDedications,
  saveSongCatalog,
  upsertSongInCatalog,
} from './data/dedications';
import { Navbar } from './components/Navbar';
import { DedicationModal } from './components/DedicationModal';
import { FeedbackModal } from './components/FeedbackModal';
import { HomeView } from './views/HomeView';
import { BrowseView } from './views/BrowseView';
import { SubmitView } from './views/SubmitView';
import { HistoryView } from './views/HistoryView';
import { AboutView } from './views/AboutView';
import { SingleDedicationView } from './views/SingleDedicationView';

function parseHashState(): { tab: NavTab; songId: string | null } {
  const raw = window.location.hash.replace('#', '').trim();
  const lower = raw.toLowerCase();
  if (lower.startsWith('song/')) {
    const id = raw.slice(5).trim();
    if (id) return { tab: 'song', songId: id };
  }
  if (
    lower === 'browse' ||
    lower === 'submit' ||
    lower === 'history' ||
    lower === 'about' ||
    lower === 'home'
  ) {
    return { tab: lower, songId: null };
  }
  return { tab: 'home', songId: null };
}

export default function App() {
  const [routeState, setRouteState] = useState<{ tab: NavTab; songId: string | null }>(
    () => parseHashState()
  );
  const [dedications, setDedications] = useState<Dedication[]>(() => loadDedications());
  const [songCatalog, setSongCatalog] = useState<SpotifyTrack[]>(() => loadSongCatalog());
  const [preselectedTrack, setPreselectedTrack] = useState<SpotifyTrack | null>(null);
  const [selectedDedication, setSelectedDedication] = useState<Dedication | null>(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [durationSec, setDurationSec] = useState(30);

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setPlayingId(null);
    setElapsedSec(0);
  }, []);

  const handleNavigate = useCallback((tab: NavTab) => {
    setRouteState({ tab, songId: null });
    window.location.hash = tab;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setRouteState(parseHashState());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Load shared dedications and song catalog from backend/D1 when configured
  useEffect(() => {
    let active = true;
    fetch('/api/dedications')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            configured?: boolean;
            dedications?: Dedication[];
            songs?: SpotifyTrack[];
          } | null
        ) => {
          if (!active || !data || !data.configured) return;
          if (Array.isArray(data.dedications)) {
            setDedications(data.dedications);
            saveDedications(data.dedications);
          }
          if (Array.isArray(data.songs)) {
            setSongCatalog(data.songs);
            saveSongCatalog(data.songs);
          }
        }
      )
      .catch(() => {
        // Keep localStorage state when offline or static-only
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const audio = new Audio();
    audioRef.current = audio;

    const onTimeUpdate = () => {
      setElapsedSec(audio.currentTime || 0);
    };
    const onLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDurationSec(audio.duration);
      }
    };
    const onEnded = () => {
      setPlayingId(null);
      setElapsedSec(0);
    };
    const onError = () => {
      setPlayingId(null);
      setElapsedSec(0);
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
    };
  }, []);

  const handleTogglePlay = useCallback(
    (dedication: Dedication) => {
      const audio = audioRef.current;
      if (!audio || !dedication.previewUrl) return;

      if (playingId === dedication.id) {
        stopAudio();
        return;
      }

      audio.src = dedication.previewUrl;
      audio.currentTime = 0;
      setDurationSec(30);
      setElapsedSec(0);
      setPlayingId(dedication.id);
      void audio.play().catch(() => {
        setPlayingId(null);
      });
    },
    [playingId, stopAudio]
  );

  const handleAddDedication = useCallback(
    (newEntry: Dedication, track: SpotifyTrack) => {
      setDedications((prev) => {
        const updated = [newEntry, ...prev];
        saveDedications(updated);
        return updated;
      });
      setSongCatalog((prev) => {
        const updated = upsertSongInCatalog(prev, track);
        saveSongCatalog(updated);
        return updated;
      });

      void fetch('/api/dedications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEntry),
      }).catch(() => {
        // Already saved in localStorage
      });
    },
    []
  );

  const handleReuseSong = useCallback(
    (track: SpotifyTrack) => {
      stopAudio();
      setPreselectedTrack(track);
      handleNavigate('submit');
    },
    [handleNavigate, stopAudio]
  );

  const singleDedication = useMemo(() => {
    if (routeState.tab !== 'song' || !routeState.songId) return null;
    return dedications.find((d) => d.id === routeState.songId) ?? null;
  }, [dedications, routeState]);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F7] text-[#141413]">
      <Navbar activeTab={routeState.tab} onNavigate={handleNavigate} />

      <main className="flex-1">
        {routeState.tab === 'home' && (
          <HomeView
            dedications={dedications}
            sharedSongsCount={songCatalog.length}
            playingId={playingId}
            elapsedSec={elapsedSec}
            durationSec={durationSec}
            onTogglePlay={handleTogglePlay}
            onOpenDetail={setSelectedDedication}
            onNavigate={handleNavigate}
          />
        )}

        {routeState.tab === 'browse' && (
          <BrowseView
            dedications={dedications}
            playingId={playingId}
            elapsedSec={elapsedSec}
            durationSec={durationSec}
            onTogglePlay={handleTogglePlay}
            onOpenDetail={setSelectedDedication}
            onNavigate={handleNavigate}
          />
        )}

        {routeState.tab === 'submit' && (
          <SubmitView
            songCatalog={songCatalog}
            preselectedTrack={preselectedTrack}
            onClearPreselectedTrack={() => setPreselectedTrack(null)}
            onAddDedication={handleAddDedication}
            onNavigate={handleNavigate}
          />
        )}

        {routeState.tab === 'history' && (
          <HistoryView
            dedications={dedications}
            playingId={playingId}
            elapsedSec={elapsedSec}
            durationSec={durationSec}
            onTogglePlay={handleTogglePlay}
            onOpenDetail={setSelectedDedication}
            onNavigate={handleNavigate}
          />
        )}

        {routeState.tab === 'about' && <AboutView onNavigate={handleNavigate} />}

        {routeState.tab === 'song' && (
          <SingleDedicationView
            dedication={singleDedication}
            isPlaying={singleDedication ? playingId === singleDedication.id : false}
            elapsedSec={
              singleDedication && playingId === singleDedication.id ? elapsedSec : 0
            }
            durationSec={
              singleDedication && playingId === singleDedication.id ? durationSec : 30
            }
            onTogglePlay={handleTogglePlay}
            onReuseSong={handleReuseSong}
            onNavigate={handleNavigate}
          />
        )}
      </main>

      <footer className="border-t border-[#E6E4DF] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <span className="font-editorial text-base font-semibold text-[#141413]">
              LittleSongForYou
            </span>
            <p className="mt-1 text-xs text-[#5E5D59]">
              Dedicated to my child and the original creator of SendTheSong.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#5E5D59]">
            <button
              type="button"
              onClick={() => handleNavigate('about')}
              className="hover:text-[#141413] cursor-pointer"
            >
              About
            </button>
            <a
              href="https://www.tiktok.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#141413]"
            >
              TikTok
            </a>
            <button
              type="button"
              onClick={() => setFeedbackOpen(true)}
              className="hover:text-[#141413] cursor-pointer"
            >
              Send Feedback
            </button>
          </div>
        </div>
      </footer>

      <DedicationModal
        dedication={selectedDedication}
        isPlaying={selectedDedication ? playingId === selectedDedication.id : false}
        elapsedSec={
          selectedDedication && playingId === selectedDedication.id ? elapsedSec : 0
        }
        durationSec={
          selectedDedication && playingId === selectedDedication.id ? durationSec : 30
        }
        onClose={() => setSelectedDedication(null)}
        onTogglePlay={handleTogglePlay}
        onReuseSong={handleReuseSong}
      />

      <FeedbackModal
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
      />
    </div>
  );
}
