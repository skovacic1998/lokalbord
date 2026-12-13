"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, Menu, X } from "lucide-react";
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
import { readBoardLink, setListFilter, type EventListFilter } from "@/lib/event-list-filter";
import type { Event, EventSubmissionDraft } from "@/lib/events";
import { openCookieSettings } from "@/lib/consent-ui";
import { ThemeToggle } from "@/components/theme-toggle";

export function Lokalbord() {
  const [listVisible, setListVisible] = useState(false);
  const [filter, setFilter] = useState<EventListFilter>("Sve");
  const [selected, setSelected] = useState<Event | null>(null);
  const [eventUnavailable, setEventUnavailable] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [submitClosing, setSubmitClosing] = useState(false);
  const draftEdited = useRef(false);
  const submissionPending = useRef(false);
  const submitOrigin = useRef<DOMRect | null>(null);
  const submitOriginElement = useRef<HTMLElement | null>(null);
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
  const posterOrigin = useRef<DOMRect | null>(null);
  const posterOriginElement = useRef<HTMLElement | null>(null);
  const trackedSubmission = useRef(false);

  useEffect(() => {
    if (!selected || submitOpen) {
      trackedPoster.current = null;
      return;
    }
    if (!analyticsEnabled || trackedPoster.current === selected.id) return;
    captureAnalytics("event_details_opened", {
      event_id: selected.id,
      category: selected.category,
    });
    trackedPoster.current = selected.id;
  }, [selected, submitOpen, analyticsEnabled]);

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
    submissionPending.current = true;
    try {
      const result = await submitEvent(draft, imageFile);
      captureAnalytics("event_submission_completed", {
        category: draft.category,
        poster_selected: Boolean(imageFile),
        poster_uploaded: result.posterUploaded,
      });
      setSubmitClosing(true);
    } finally {
      submissionPending.current = false;
    }
  }

  function showView(next: EventListFilter | null) {
    const url = new URL(window.location.href);
    setListFilter(url, next);
    if (url.href !== window.location.href) window.history.replaceState(null, "", url);
    setListVisible(next !== null);
    if (next) setFilter(next);
  }

  // Only restore these on navigation. Refreshing event data must not reopen a form.
  useEffect(() => {
    function syncBoardLink() {
      const link = readBoardLink(new URLSearchParams(window.location.search));
      setListVisible(Boolean(link.filter));
      if (link.filter) setFilter(link.filter);
      setMissingOpen(false);
      setMenuOpen(false);
      // Preserve unsaved input and in-flight requests during same-page navigation.
      if (draftEdited.current || submissionPending.current) return;
      submitOrigin.current = null;
      submitOriginElement.current = null;
      setSubmitClosing(false);
      setSubmitOpen(link.submit);
    }
    syncBoardLink();
    window.addEventListener("popstate", syncBoardLink);
    return () => window.removeEventListener("popstate", syncBoardLink);
  }, []);

  function finishSubmitClose() {
    draftEdited.current = false;
    const url = new URL(window.location.href);
    if (url.searchParams.has("dodaj")) {
      url.searchParams.delete("dodaj");
      window.history.replaceState(null, "", url);
    }
    setSubmitOpen(false);
    setSubmitClosing(false);
  }

  function openSubmit(origin: HTMLElement) {
    submitOriginElement.current = origin;
    submitOrigin.current = origin.getBoundingClientRect();
    setSubmitClosing(false);
    setSubmitOpen(true);
  }

  function openEvent(event: Event, origin?: HTMLElement) {
    const poster = !listVisible
      ? Array.from(document.querySelectorAll<HTMLElement>("[data-poster-id]"))
        .find((element) => element.dataset.posterId === event.id)?.querySelector<HTMLElement>(".poster-frame")
      : null;
    posterOriginElement.current = origin ?? poster ?? null;
    posterOrigin.current = posterOriginElement.current?.getBoundingClientRect() ?? null;
    const url = new URL(window.location.href);
    url.searchParams.set("event", event.id);

    window.history.pushState(null, "", url);
    setEventUnavailable(false);
    setSelected(event);
  }

  function closeEvent() {
    const url = new URL(window.location.href);
    url.searchParams.delete("event");
    url.searchParams.delete("dodaj");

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
    function onPopState() {
      posterOrigin.current = null;
      posterOriginElement.current = null;
      syncSelectedEvent();
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [activeEvents, isLoading, loadError]);


  return (
    <>
      <div style={{ display: "contents" }} inert={submitOpen || missingOpen || !!selected || eventUnavailable}>
      <header className="wall-bar">
        <div className="wall-brand">
          <button
            type="button"
            onClick={() => { showView(null); navigation.resetView(); }}
            aria-label="Lokalbord — prikaži cijeli pano"
          >
            LOKALBORD
          </button>
          <h1>Događaji u Kutini</h1>
        </div>
        <div className="wall-actions">
          <ThemeToggle />
          <button type="button" onClick={(event) => openSubmit(event.currentTarget)}>
            DODAJ PLAKAT
          </button>
        </div>
      </header>
      <div className={listStyles.boardLayer} data-visible={!listVisible} inert={listVisible}>
      <BoardViewport
        events={activeEvents}
        newPosterIds={newPosterIds}
        now={now}
        navigation={navigation}
        onSelect={openEvent}
        onAdd={openSubmit}
        isLoading={isLoading}
        loadError={loadError}
      />
      </div>
      <EventList events={activeEvents} now={now} filter={filter} onFilter={showView} onSelect={openEvent} isLoading={isLoading} loadError={loadError} visible={listVisible} onRetry={refresh} />
      <div className={listStyles.switcher} role="group" aria-label="Prikaz događaja">
        <button type="button" aria-pressed={!listVisible} onClick={() => showView(null)}>Pano</button>
        <button type="button" aria-pressed={listVisible} onClick={() => showView(filter)}>Popis</button>
      </div>
      <button className="missing-event-trigger desktop-missing-event" type="button" onClick={() => setMissingOpen(true)}>
        Nedostaje neki događaj? <span aria-hidden="true">↗</span>
      </button>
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
        <button className="mobile-menu-trigger" type="button" aria-label={menuOpen ? "Zatvori izbornik" : "Otvori izbornik"} aria-expanded={menuOpen} aria-controls="mobile-menu-navigation" onClick={() => setMenuOpen((open) => !open)}>
          {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>
      </div>
      </div>
      <MissingEventPrompt open={missingOpen} onClose={() => setMissingOpen(false)} />
      {!submitOpen && selected && <EventDetailsDialog key={selected.id} event={selected} onClose={closeEvent} origin={posterOrigin.current} getOrigin={() => {
        if (!posterOrigin.current) return null;
        const element = posterOriginElement.current;
        if (element?.isConnected) return element.getBoundingClientRect();
        if (!element?.classList.contains("poster-frame")) return null;
        const poster = Array.from(document.querySelectorAll<HTMLElement>("[data-poster-id]"))
          .find((item) => item.dataset.posterId === selected.id)?.querySelector<HTMLElement>(".poster-frame");
        return poster?.getBoundingClientRect() ?? null;
      }} />}
      {!submitOpen && eventUnavailable && (
        <Modal className="submit-modal" titleId="unavailable-title" onClose={closeEvent}>
          <h2 id="unavailable-title">Ovaj događaj više nije dostupan.</h2>
          <button className="detail-back" type="button" onClick={closeEvent}>
            {listVisible ? "Natrag na popis" : "Natrag na pano"}
          </button>
        </Modal>
      )}
      {submitOpen && (
        <SubmitEventDialog
          closing={submitClosing}
          origin={submitOrigin.current}
          getOrigin={() => submitOriginElement.current?.isConnected ? submitOriginElement.current.getBoundingClientRect() : null}
          onClose={() => setSubmitClosing(true)}
          onClosed={finishSubmitClose}
          onEdit={() => { draftEdited.current = true; }}
          onSubmit={handleSubmit}
        />
      )}
      {notice && (
        <div className="toast">
          <Check size={19} /> {notice}
        </div>
      )}
    </>
  );
}
