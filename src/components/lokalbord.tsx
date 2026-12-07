"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check } from "lucide-react";
import Link from "next/link";
import { canCaptureAnalytics, captureAnalytics, subscribeAnalytics } from "@/lib/analytics";
import { EventList } from "@/components/board/event-list";
import listStyles from "@/components/board/event-list.module.css";
import { NavigableBoard } from "@/components/board/navigable-board";
import { EventDetailsDialog } from "@/components/board/event-details-dialog";
import { Modal } from "@/components/board/modal";
import { SubmitEventDialog } from "@/components/board/submit-event-dialog";
import { DemoPrompt } from "@/components/board/demo-prompt";
import { MissingEventPrompt } from "@/components/board/missing-event-prompt";
import { useBoardEvents } from "@/hooks/use-board-events";
import { useNewPosters } from "@/hooks/use-new-posters";
import type { Event, EventSubmissionDraft } from "@/lib/events";
import { openCookieSettings } from "@/lib/consent-ui";
import { ThemeToggle } from "@/components/theme-toggle";
import { createEventHistory } from "@/lib/event-history";

export function Lokalbord() {
  const [listVisible, setListVisible] = useState(false);
  const eventHistory = useRef<ReturnType<typeof createEventHistory> | null>(null);
  const [selected, setSelected] = useState<Event | null>(null);
  const [eventUnavailable, setEventUnavailable] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [missingOpen, setMissingOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 600px)");
    function closeMenuOnDesktop() { if (!mobile.matches) setMenuOpen(false); }
    mobile.addEventListener("change", closeMenuOnDesktop);
    return () => mobile.removeEventListener("change", closeMenuOnDesktop);
  }, []);

  const { activeEvents, now, submitEvent, notice, isLoading, loadError, isRefreshing, refreshError, refresh } =
    useBoardEvents();
  const resetBoard = useRef<() => void>(() => {});
  const [boardReady, setBoardReady] = useState(false);
  const boardVisible = !listVisible && boardReady && !isLoading && !loadError && !selected && !eventUnavailable && !submitOpen && !missingOpen && !menuOpen;
  const newPosterIds = useNewPosters(activeEvents, boardVisible && !isRefreshing && !refreshError, refresh);


  const analyticsEnabled = useSyncExternalStore(subscribeAnalytics, canCaptureAnalytics, () => false);
  const trackedPoster = useRef<string | null>(null);
  const trackedSubmission = useRef(false);

  useEffect(() => {
    if (!selected) {
      trackedPoster.current = null;
      return;
    }
    if (!analyticsEnabled || trackedPoster.current === selected.id) return;
    captureAnalytics("event_details_opened", {
      event_id: selected.id,
      category: selected.category,
    });
    trackedPoster.current = selected.id;
  }, [selected, analyticsEnabled]);

  useEffect(() => {
    if (!submitOpen) {
      trackedSubmission.current = false;
      return;
    }
    if (!analyticsEnabled || trackedSubmission.current) return;
    captureAnalytics("event_submission_started");
    trackedSubmission.current = true;
  }, [submitOpen, analyticsEnabled]);

  async function handleSubmit(
    draft: EventSubmissionDraft,
    imageFile: File | null,
    submissionId?: string,
  ) {
    const result = await submitEvent(draft, imageFile, submissionId);
    if (result.posterUploaded) captureAnalytics("event_submission_completed", {
      category: draft.category,
      poster_selected: Boolean(imageFile),
      poster_uploaded: result.posterUploaded,
    });
    if (result.posterUploaded) setSubmitOpen(false);
    return result;
  }

  function openEvent(event: Event) {
    eventHistory.current ??= createEventHistory(window);
    if (!eventHistory.current.open(event.id)) return;
    setEventUnavailable(false);
    setSelected(event);
  }

  function closeEvent() {
    eventHistory.current ??= createEventHistory(window);
    if (!eventHistory.current.close()) return;
    setEventUnavailable(false);
    setSelected(null);
  }

  useEffect(() => {
    function syncSelectedEvent() {
      const url = new URL(window.location.href);
      const eventId = url.searchParams.get("event");
      const event = activeEvents.find((item) => item.id === eventId);

      setSelected(event ?? null);
      setEventUnavailable(eventId !== null && !isLoading && !loadError && !event);
    }

    function handlePopState() {
      eventHistory.current?.onPopState();
      syncSelectedEvent();
    }

    syncSelectedEvent();
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [activeEvents, isLoading, loadError]);


  return (
    <>
      <header className="wall-bar">
        <div className="wall-brand">
          <button
            type="button"
            onClick={() => resetBoard.current()}
            aria-label="Lokalbord — prikaži cijeli pano"
          >
            LOKALBORD
          </button>
          <h1>Događaji u Kutini</h1>
        </div>
        <div className="wall-actions">
          <ThemeToggle />
          <button type="button" onClick={() => setSubmitOpen(true)}>
            DODAJ PLAKAT
          </button>
        </div>
      </header>
      <div aria-hidden={listVisible} inert={listVisible} style={{ visibility: listVisible ? "hidden" : "visible" }}>
      <NavigableBoard
        events={activeEvents}
        newPosterIds={newPosterIds}
        now={now}
        resetBoard={resetBoard}
        onReady={setBoardReady}
        onSelect={openEvent}
        onAdd={() => setSubmitOpen(true)}
        isLoading={isLoading}
        loadError={loadError}
        onRetry={refresh}
      />
      </div>
      <EventList events={activeEvents} now={now} onSelect={openEvent} isLoading={isLoading} loadError={loadError} visible={listVisible} onRetry={refresh} />
      <div className={listStyles.switcher} role="group" aria-label="Prikaz događaja">
        <button type="button" aria-pressed={!listVisible} onClick={() => setListVisible(false)}>Pano</button>
        <button type="button" aria-pressed={listVisible} onClick={() => setListVisible(true)}>Popis</button>
      </div>
      <button className="missing-event-trigger desktop-missing-event" type="button" onClick={() => setMissingOpen(true)}>
        Nedostaje neki događaj? <span aria-hidden="true">↗</span>
      </button>
      <MissingEventPrompt open={missingOpen} onClose={() => setMissingOpen(false)} />
      <DemoPrompt boardVisible={boardVisible} />
      <nav className="board-footer desktop-board-footer" aria-label="Informacije o Lokalbordu">
        <Link className="board-news-link" href="/novosti">Što je novo?</Link>
        <Link href="/kako-koristiti">Kako koristiti</Link>
        <Link href="/uvjeti-koristenja">Uvjeti korištenja</Link>
        <Link href="/politika-privatnosti">Privatnost</Link>
      </nav>
      <details className="mobile-board-menu" open={menuOpen} onToggle={(event) => setMenuOpen(event.currentTarget.open)}>
        <summary>Izbornik</summary>
        <nav aria-label="Informacije o Lokalbordu">
          <Link href="/novosti">Što je novo?</Link>
          <Link href="/kako-koristiti">Kako koristiti</Link>
          <Link href="/uvjeti-koristenja">Uvjeti korištenja</Link>
          <Link href="/politika-privatnosti">Privatnost</Link>
          <button type="button" onClick={() => { setMenuOpen(false); openCookieSettings(); }}>Postavke kolačića</button>
          <button type="button" onClick={() => { setMenuOpen(false); setMissingOpen(true); }}>Nedostaje neki događaj? ↗</button>
        </nav>
      </details>
      {selected && <EventDetailsDialog event={selected} onClose={closeEvent} />}
      {eventUnavailable && (
        <Modal className="submit-modal" titleId="unavailable-title" onClose={closeEvent}>
          <h2 id="unavailable-title">Ovaj događaj više nije dostupan.</h2>
          <button className="detail-back" type="button" onClick={closeEvent}>
            Natrag na pano
          </button>
        </Modal>
      )}
      <SubmitEventDialog
        open={submitOpen}
        onClose={() => setSubmitOpen(false)}
        onSubmit={handleSubmit}
      />
      {refreshError && (
        <div className="refresh-notice" role="status">
          <span>Osvježavanje nije uspjelo.</span>
          <button type="button" onClick={refresh}>Pokušaj ponovno</button>
        </div>
      )}
      {notice && (
        <div className="toast">
          <Check size={19} /> {notice}
        </div>
      )}
    </>
  );
}
