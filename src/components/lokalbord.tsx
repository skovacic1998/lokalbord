"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check } from "lucide-react";
import Link from "next/link";
import { canCaptureAnalytics, captureAnalytics, subscribeAnalytics } from "@/lib/analytics";
import { BoardViewport } from "@/components/board/board-viewport";
import { EventDetailsDialog } from "@/components/board/event-details-dialog";
import { Modal } from "@/components/board/modal";
import { SubmitEventDialog } from "@/components/board/submit-event-dialog";
import { DemoPrompt } from "@/components/board/demo-prompt";
import { MissingEventPrompt } from "@/components/board/missing-event-prompt";
import { useBoardEvents } from "@/hooks/use-board-events";
import { useBoardNavigation } from "@/hooks/use-board-navigation";
import { useNewPosters } from "@/hooks/use-new-posters";
import type { Event, EventSubmissionDraft } from "@/lib/events";
import { ThemeToggle } from "@/components/theme-toggle";
import { createEventHistory } from "@/lib/event-history";

export function Lokalbord() {
  const eventHistory = useRef<ReturnType<typeof createEventHistory> | null>(null);
  const [selected, setSelected] = useState<Event | null>(null);
  const [eventUnavailable, setEventUnavailable] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const { activeEvents, now, submitEvent, notice, isLoading, loadError, refresh } =
    useBoardEvents();
  const navigation = useBoardNavigation((id) => {
    const event = activeEvents.find((event) => event.id === id);

    if (event) {
      openEvent(event);
    }
  });
  const boardVisible = navigation.ready && !isLoading && !loadError && !selected && !eventUnavailable && !submitOpen;
  const newPosterIds = useNewPosters(activeEvents, boardVisible, refresh);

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
            onClick={navigation.resetView}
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
      <MissingEventPrompt />
      <DemoPrompt boardVisible={boardVisible} />
      <nav className="board-footer" aria-label="Informacije o Lokalbordu">
        <Link className="board-news-link" href="/novosti">Što je novo?</Link>
        <Link href="/kako-koristiti">Kako koristiti</Link>
        <Link href="/uvjeti-koristenja">Uvjeti korištenja</Link>
        <Link href="/politika-privatnosti">Privatnost</Link>
      </nav>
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
