/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Dedication, NavTab, SpotifyTrack } from './types';
import {
  loadDedications,
  loadSongCatalog,
  saveDedications,
  saveSongCatalog,
  upsertSongInCatalog,
} from './data/dedications';
import { Navbar } from './components/Navbar';
import { FeedbackModal } from './components/FeedbackModal';
import { ReportModal } from './components/ReportModal';
import { HomeView } from './views/HomeView';
import { BrowseView } from './views/BrowseView';
import { SubmitView } from './views/SubmitView';
import { HistoryView } from './views/HistoryView';
import { AboutView } from './views/AboutView';
import { SingleDedicationView } from './views/SingleDedicationView';

function parseHashState(): { tab: NavTab; songId: string | null } {
  const path = window.location.pathname.trim();
  if (path.toLowerCase().startsWith('/song/')) {
    const pathId = path.slice(6).replace(/\/+$/, '').trim();
    if (pathId) return { tab: 'song', songId: pathId };
  }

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
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [turnstileSiteKey, setTurnstileSiteKey] = useState<string>(
    () => (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined) || ''
  );

  const handleNavigate = useCallback((tab: NavTab) => {
    setRouteState({ tab, songId: null });
    if (window.location.pathname !== '/') {
      window.history.replaceState(null, '', '/');
    }
    window.location.hash = tab;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenDedicationPage = useCallback((dedication: Dedication) => {
    setRouteState({ tab: 'song', songId: dedication.id });
    window.location.hash = `song/${dedication.id}`;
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
            turnstileSiteKey?: string;
          } | null
        ) => {
          if (!active || !data) return;
          if (typeof data.turnstileSiteKey === 'string' && data.turnstileSiteKey) {
            setTurnstileSiteKey((prev) => prev || data.turnstileSiteKey || '');
          }
          if (!data.configured) return;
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

  const handleAddDedication = useCallback(
    async (
      newEntry: Dedication,
      track: SpotifyTrack,
      turnstileToken?: string
    ): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch('/api/dedications', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...newEntry, turnstileToken }),
        });
        if (!res.ok) {
          const payload = (await res.json().catch(() => null)) as {
            error?: string;
          } | null;
          return {
            ok: false,
            error: payload?.error || 'Could not publish dedication. Please retry.',
          };
        }
      } catch {
        // Offline/static fallback: continue saving locally
      }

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
      return { ok: true };
    },
    []
  );

  const handleReuseSong = useCallback(
    (track: SpotifyTrack) => {
      setPreselectedTrack(track);
      handleNavigate('submit');
    },
    [handleNavigate]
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
            onOpenDetail={handleOpenDedicationPage}
            onNavigate={handleNavigate}
          />
        )}

        {routeState.tab === 'browse' && (
          <BrowseView
            dedications={dedications}
            onOpenDetail={handleOpenDedicationPage}
            onNavigate={handleNavigate}
          />
        )}

        {routeState.tab === 'submit' && (
          <SubmitView
            songCatalog={songCatalog}
            preselectedTrack={preselectedTrack}
            turnstileSiteKey={turnstileSiteKey}
            onClearPreselectedTrack={() => setPreselectedTrack(null)}
            onAddDedication={handleAddDedication}
            onNavigate={handleNavigate}
          />
        )}

        {routeState.tab === 'history' && (
          <HistoryView
            dedications={dedications}
            onOpenDetail={handleOpenDedicationPage}
            onNavigate={handleNavigate}
          />
        )}

        {routeState.tab === 'about' && <AboutView onNavigate={handleNavigate} />}

        {routeState.tab === 'song' && (
          <SingleDedicationView
            dedication={singleDedication}
            onReuseSong={handleReuseSong}
            onNavigate={handleNavigate}
          />
        )}
      </main>

      <footer className="border-t border-[#E6E4DF] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/1_411f041c.png"
              alt="Enj Archives logo"
              className="h-9 w-9 shrink-0 rounded-lg border border-[#E6E4DF] bg-white object-contain"
            />
            <div>
              <span className="font-editorial text-base font-semibold text-[#141413]">
                LittleSongForYou
              </span>
              <p className="mt-0.5 text-xs text-[#5E5D59]">
                Dedicated to a younger self, inspired by SendTheSong.
              </p>
            </div>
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
              href="https://www.tiktok.com/@enj.archives"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#141413]"
            >
              TikTok
            </a>
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="hover:text-[#141413] cursor-pointer"
            >
              Report a Submission
            </button>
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

      <FeedbackModal
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
      />

      <ReportModal
        open={reportOpen}
        defaultNoteLink={
          routeState.tab === 'song' && routeState.songId && typeof window !== 'undefined'
            ? `${window.location.origin}/#song/${routeState.songId}`
            : ''
        }
        onClose={() => setReportOpen(false)}
      />
    </div>
  );
}
