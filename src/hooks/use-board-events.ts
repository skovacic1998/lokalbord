import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type Event, type EventSubmissionDraft } from "@/lib/events";
import { getCurrentEvents, submitEvent as sendEventSubmission } from "@/lib/events-api";
import { posthogLog } from "@/lib/posthog-log";

export function useBoardEvents() {
  const [events, setEvents] = useState<Event[]>([]);
  const [now, setNow] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [refreshError, setRefreshError] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [request, setRequest] = useState(0);
  const hasLoaded = useRef(false);
  const currentRequest = useRef<AbortController | null>(null);
  const refresh = useCallback(() => {
    currentRequest.current?.abort();
    if (hasLoaded.current) setIsRefreshing(true);
    else setIsLoading(true);
    setLoadError(false);
    setRefreshError(false);
    setRequest((value) => value + 1);
  }, []);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    currentRequest.current = controller;

    getCurrentEvents(controller.signal)
      .then((loadedEvents) => {
        if (controller.signal.aborted) return;
        hasLoaded.current = true;
        setEvents(loadedEvents);
        setLoadError(false);
        setRefreshError(false);
        posthogLog.info("event_board_load_completed", {
          event_count: loadedEvents.length,
        });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        if (hasLoaded.current) setRefreshError(true);
        else setLoadError(true);
        posthogLog.warn("event_board_load_failed");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      });

    return () => controller.abort();
  }, [request]);

  useEffect(() => () => {
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
  }, []);

  const activeEvents = useMemo(
    () => events.filter((event) => !now || new Date(event.endsAt).getTime() > now),
    [events, now],
  );

  async function submitEvent(draft: EventSubmissionDraft, imageFile: File | null) {
    const result = await sendEventSubmission(draft, imageFile);
    posthogLog.info("event_submission_request_completed", {
      poster_uploaded: result.posterUploaded,
    });
    setNotice(result.posterUploaded
      ? "Prijedlog je poslan na pregled. Nakon odobrenja pojavit će se na panou."
      : "Prijedlog je poslan na pregled, ali plakat nije učitan.");
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 6500);
    return result;
  }

  return { activeEvents, now, submitEvent, notice, isLoading, loadError, isRefreshing, refreshError, refresh };
}
