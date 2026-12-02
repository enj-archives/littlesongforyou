/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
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
import { HomeView } from './views/HomeView';
import { BrowseView } from './views/BrowseView';
import { SubmitView } from './views/SubmitView';
import { AboutView } from './views/AboutView';

function parseHashTab(): NavTab {
  const hash = window.location.hash.replace('#', '').toLowerCase();
  if (hash === 'browse' || hash === 'submit' || hash === 'about' || hash === 'home') {
    return hash;
  }
  return 'home';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>(() => parseHashTab());
  const [dedications, setDedications] = useState<Dedication[]>(() => loadDedications());
  const [songCatalog, setSongCatalog] = useState<SpotifyTrack[]>(() => loadSongCatalog());
  const [preselectedTrack, setPreselectedTrack] = useState<SpotifyTrack | null>(null);
  const [selectedDedication, setSelectedDedication] = useState<Dedication | null>(null);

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
    setActiveTab(tab);
    window.location.hash = tab;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setActiveTab(parseHashTab());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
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

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F7] text-[#141413]">
      <Navbar activeTab={activeTab} onNavigate={handleNavigate} />

      <main className="flex-1">
        {activeTab === 'home' && (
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

        {activeTab === 'browse' && (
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

        {activeTab === 'submit' && (
          <SubmitView
            songCatalog={songCatalog}
            preselectedTrack={preselectedTrack}
            onClearPreselectedTrack={() => setPreselectedTrack(null)}
            onAddDedication={handleAddDedication}
            onNavigate={handleNavigate}
          />
        )}

        {activeTab === 'about' && <AboutView onNavigate={handleNavigate} />}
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
              onClick={() => handleNavigate('home')}
              className="hover:text-[#141413] cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('browse')}
              className="hover:text-[#141413] cursor-pointer"
            >
              Browse
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('submit')}
              className="hover:text-[#141413] cursor-pointer"
            >
              Submit
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('about')}
              className="hover:text-[#141413] cursor-pointer"
            >
              About &amp; pages.dev Setup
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
    </div>
  );
}
