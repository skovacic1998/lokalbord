import { useId, useState, type CSSProperties } from "react";
import { ArrowLeft, CalendarDays, ChevronDown, Download, ExternalLink, MapPin, Share2 } from "lucide-react";
import { captureAnalytics } from "@/lib/analytics";
import { calendarFile, googleCalendarUrl } from "@/lib/calendar";
import { googleMapsUrl, type Event } from "@/lib/events";
import { formatDate } from "@/lib/format-date";
import { Modal } from "./modal";
import { Poster } from "./poster";
import styles from "./event-details-dialog.module.css";

type EventDetailsDialogProps = {
  event: Event;
  onClose: () => void;
  origin: DOMRect | null;
  getOrigin: () => DOMRect | null;
};

function DetailPoster({ event }: { event: Event }) {
  const [ratio, setRatio] = useState(246 / 348);

  return (
    <div className="detail-poster" style={{ "--detail-poster-ratio": ratio } as CSSProperties}>
      <Poster event={event} image={event.previewImage ?? event.image} onImageLoad={(width, height) => setRatio(width / height)} />
    </div>
  );
}

export function EventDetailsDialog({
  event,
  onClose,
  origin,
  getOrigin,
}: EventDetailsDialogProps) {
  const [copyStatus, setCopyStatus] = useState("");
  const [closing, setClosing] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const calendarId = useId();
  const mapsUrl = googleMapsUrl(event.venue);
  const hasCalendar = Number.isFinite(Date.parse(event.startsAt));

  function downloadCalendar() {
    const content = calendarFile(event, window.location.origin);
    if (!content) return;
    const url = URL.createObjectURL(new Blob([content], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "lokalbord-dogadaj.ics";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  async function handleShare() {
    const url = new URL(window.location.pathname, window.location.origin);
    url.searchParams.set("event", event.id);

    if (navigator.share) {
      try {
        await navigator.share({ title: event.title, url: url.toString() });
        captureAnalytics("event_shared", {
          event_id: event.id,
          category: event.category,
          share_method: "native_share",
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setCopyStatus("Dijeljenje nije uspjelo.");
      }
      return;
    }

    try {
      await navigator.clipboard.writeText(url.toString());
      captureAnalytics("event_shared", {
        event_id: event.id,
        category: event.category,
        share_method: "clipboard",
      });
      setCopyStatus("Poveznica je kopirana.");
    } catch (error) {
      console.error("Kopiranje poveznice nije uspjelo", error);
      setCopyStatus("Poveznicu nije moguće kopirati.");
    }
  }

  return (
    <Modal className={`detail-modal ${styles.modal}`} backdropClassName={styles.backdrop} titleId="detail-title" onClose={() => setClosing(true)} origin={origin} getOrigin={getOrigin} closing={closing} onClosed={onClose}>
      <div className="detail-poster-column">
        <DetailPoster key={`${event.id}:${event.previewImage ?? event.image ?? ""}`} event={event} />
      </div>
      <div className="detail-copy">
        <span className="eyebrow">{event.category.toUpperCase()} / KUTINA</span>
        <div className="detail-title-row">
          <h2 id="detail-title">{event.title}</h2>
          <button className="detail-share" type="button" onClick={handleShare}>
            <Share2 size={16} /> Podijeli
          </button>
        </div>
        {copyStatus && <div className="detail-copy-status" role="status">{copyStatus}</div>}
        <p>{event.description}</p>
        <div className="detail-facts">
          <div className={styles.fact}>
            {hasCalendar ? (
              <>
                <button className={styles.factTrigger} type="button" aria-expanded={calendarOpen} aria-controls={calendarId} onClick={() => setCalendarOpen(!calendarOpen)}>
                  <CalendarDays size={19} aria-hidden="true" />
                  <span className={styles.factText}>
                    <small>DATUM I VRIJEME</small>
                    <span>{formatDate(event.startsAt)}</span>
                    <span className={styles.factHint}>Dodaj u kalendar</span>
                  </span>
                  <ChevronDown className={styles.factIcon} size={17} aria-hidden="true" />
                </button>
                <div id={calendarId} className={styles.calendarPanel} data-open={calendarOpen} inert={!calendarOpen}>
                  <div className={styles.calendarPanelInner}>
                    <div className={styles.calendarOptions}>
                      <a href={googleCalendarUrl(event, "https://lokalbord.skovacic.dev") ?? undefined} target="_blank" rel="noopener noreferrer">Google kalendar <ExternalLink size={16} aria-hidden="true" /></a>
                      <button type="button" onClick={downloadCalendar}>Apple, Outlook i ostali <Download size={16} aria-hidden="true" /></button>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className={styles.factFallback}><CalendarDays size={19} /><span><small>DATUM I VRIJEME</small>{formatDate(event.startsAt)}</span></div>
            )}
          </div>
          <div className={styles.fact}>
            {mapsUrl ? (
              <a className={styles.factTrigger} href={mapsUrl} target="_blank" rel="noopener noreferrer">
                <MapPin size={19} aria-hidden="true" />
                <span className={styles.factText}>
                  <small>LOKACIJA</small>
                  {event.venue}
                  <span className={styles.factHint}>Otvori u Google kartama</span>
                </span>
                <ExternalLink className={styles.factIcon} size={16} aria-hidden="true" />
              </a>
            ) : (
              <div className={styles.factFallback}>
                <MapPin size={19} aria-hidden="true" />
                <span><small>LOKACIJA</small>{event.venue}</span>
              </div>
            )}
          </div>
        </div>
        <button className="detail-back" type="button" onClick={() => setClosing(true)}>
          <ArrowLeft size={18} /> Natrag
        </button>
      </div>
    </Modal>
  );
}
