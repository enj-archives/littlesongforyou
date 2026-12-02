/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { Dedication, NavTab } from './types';
import { loadDedications, saveDedications } from './data/dedications';
import { songPreviewSynth } from './utils/audioPreview';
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
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [selectedDedication, setSelectedDedication] = useState<Dedication | null>(null);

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
    return () => {
      songPreviewSynth.stop();
    };
  }, []);

  useEffect(() => {
    if (!playingId) return;
    const activeItem = dedications.find((d) => d.id === playingId);
    if (!activeItem) return;

    const timer = window.setInterval(() => {
      setElapsedSec((prev) => {
        if (prev + 1 >= activeItem.durationSec) {
          songPreviewSynth.stop();
          setPlayingId(null);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [playingId, dedications]);

  const handleTogglePlay = useCallback(
    (dedication: Dedication) => {
      if (playingId === dedication.id) {
        songPreviewSynth.stop();
        setPlayingId(null);
        setElapsedSec(0);
        return;
      }

      songPreviewSynth.start(dedication.mood);
      setPlayingId(dedication.id);
      setElapsedSec(0);

      setDedications((prev) => {
        const updated = prev.map((item) =>
          item.id === dedication.id ? { ...item, plays: item.plays + 1 } : item
        );
        saveDedications(updated);
        return updated;
      });

      setSelectedDedication((prev) =>
        prev && prev.id === dedication.id ? { ...prev, plays: prev.plays + 1 } : prev
      );
    },
    [playingId]
  );

  const handleAddDedication = useCallback((newEntry: Dedication) => {
    setDedications((prev) => {
      const updated = [newEntry, ...prev];
      saveDedications(updated);
      return updated;
    });
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F7] text-[#141413]">
      <Navbar activeTab={activeTab} onNavigate={handleNavigate} />

      <main className="flex-1">
        {activeTab === 'home' && (
          <HomeView
            dedications={dedications}
            playingId={playingId}
            elapsedSec={elapsedSec}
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
            onTogglePlay={handleTogglePlay}
            onOpenDetail={setSelectedDedication}
            onNavigate={handleNavigate}
          />
        )}

        {activeTab === 'submit' && (
          <SubmitView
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
        onClose={() => setSelectedDedication(null)}
        onTogglePlay={handleTogglePlay}
      />
    </div>
  );
}
