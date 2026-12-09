"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, ChevronDown, Menu, X } from "lucide-react";
import Link from "next/link";
import { canCaptureAnalytics, captureAnalytics, subscribeAnalytics } from "@/lib/analytics";
import { EventList } from "@/components/board/event-list";
import listStyles from "@/components/board/event-list.module.css";
import { BoardViewport } from "@/components/board/board-viewport";
import { EventDetailsDialog } from "@/components/board/event-details-dialog";
import { Modal } from "@/components/board/modal";
import { SubmitEventDialog } from "@/components/board/submit-event-dialog";
import { MissingEventPrompt } from "@/components/board/missing-event-prompt";
import { useBoardEvents } from "@/hooks/use-board-events";
import { useBoardNavigation } from "@/hooks/use-board-navigation";
import { useNewPosters } from "@/hooks/use-new-posters";
import type { Event, EventSubmissionDraft } from "@/lib/events";
import { openCookieSettings } from "@/lib/consent-ui";
import { ThemeToggle } from "@/components/theme-toggle";

export function Lokalbord() {
  const [listVisible, setListVisible] = useState(false);
  const [selected, setSelected] = useState<Event | null>(null);
  const [eventUnavailable, setEventUnavailable] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [missingOpen, setMissingOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 600px)");
    function closeMenuOnDesktop() { if (!mobile.matches) setMenuOpen(false); }
    mobile.addEventListener("change", closeMenuOnDesktop);
    return () => mobile.removeEventListener("change", closeMenuOnDesktop);
  }, []);
  useEffect(() => {
    if (!menuOpen) return;
    function dismiss(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuRef.current?.querySelector<HTMLButtonElement>(".mobile-menu-trigger")?.focus();
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const { activeEvents, now, submitEvent, notice, isLoading, loadError, refresh } =
    useBoardEvents();
  const navigation = useBoardNavigation((id) => {
    const event = activeEvents.find((event) => event.id === id);

    if (event) {
      openEvent(event);
    }
  }, activeEvents, isLoading, loadError);
  const boardVisible = !listVisible && navigation.ready && !isLoading && !loadError && !selected && !eventUnavailable && !submitOpen && !missingOpen && !menuOpen;
  const newPosterIds = useNewPosters(activeEvents, boardVisible, refresh, listVisible && !isLoading && !loadError);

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
  ) {
    const result = await submitEvent(draft, imageFile);
    captureAnalytics("event_submission_completed", {
      category: draft.category,
      poster_selected: Boolean(imageFile),
      poster_uploaded: result.posterUploaded,
    });
    setSubmitOpen(false);
  }

  function openEvent(event: Event) {
    const url = new URL(window.location.href);
    url.searchParams.set("event", event.id);

    window.history.pushState(null, "", url);
    setEventUnavailable(false);
    setSelected(event);
  }

  function closeEvent() {
    const url = new URL(window.location.href);
    url.searchParams.delete("event");

    window.history.pushState(null, "", url);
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

    syncSelectedEvent();
    window.addEventListener("popstate", syncSelectedEvent);
    return () => window.removeEventListener("popstate", syncSelectedEvent);
  }, [activeEvents, isLoading, loadError]);


  return (
    <>
      <header className="wall-bar">
        <div className="wall-brand">
          <button
            type="button"
            onClick={() => { setListVisible(false); navigation.resetView(); }}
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
      <div hidden={listVisible}>
      <BoardViewport
        events={activeEvents}
        newPosterIds={newPosterIds}
        now={now}
        navigation={navigation}
        onSelect={openEvent}
        onAdd={() => setSubmitOpen(true)}
        isLoading={isLoading}
        loadError={loadError}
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
      <nav className="board-footer desktop-board-footer" aria-label="Informacije o Lokalbordu">
        <Link className="board-news-link" href="/novosti">Što je novo?</Link>
        <Link href="/kako-koristiti">Kako koristiti</Link>
        <Link href="/uvjeti-koristenja">Uvjeti korištenja</Link>
        <Link href="/politika-privatnosti">Privatnost</Link>
      </nav>
      <div className="mobile-board-menu" ref={menuRef}>
        <div className="mobile-menu-panel" data-open={menuOpen} inert={!menuOpen}>
        <nav id="mobile-menu-navigation" aria-label="Informacije o Lokalbordu">
          <Link href="/novosti">Što je novo?</Link>
          <Link href="/kako-koristiti">Kako koristiti</Link>
          <Link href="/uvjeti-koristenja">Uvjeti korištenja</Link>
          <Link href="/politika-privatnosti">Privatnost</Link>
          <button type="button" onClick={() => { setMenuOpen(false); openCookieSettings(); }}>Postavke kolačića</button>
          <button type="button" onClick={() => { setMenuOpen(false); setMissingOpen(true); }}>Nedostaje neki događaj?</button>
        </nav>
        </div>
        <button className="mobile-menu-trigger" type="button" aria-expanded={menuOpen} aria-controls="mobile-menu-navigation" onClick={() => setMenuOpen((open) => !open)}>
          {menuOpen ? <X size={17} aria-hidden="true" /> : <Menu size={17} aria-hidden="true" />}
          Izbornik <ChevronDown className="mobile-menu-chevron" size={15} aria-hidden="true" />
        </button>
      </div>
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
      {notice && (
        <div className="toast">
          <Check size={19} /> {notice}
        </div>
      )}
    </>
  );
}
