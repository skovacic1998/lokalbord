import { useState, type CSSProperties } from "react";
import { ArrowLeft, CalendarDays, MapPin, Share2 } from "lucide-react";
import { captureAnalytics } from "@/lib/analytics";
import type { Event } from "@/lib/events";
import { formatDate } from "@/lib/format-date";
import { Modal } from "./modal";
import { Poster } from "./poster";
import styles from "./event-details-dialog.module.css";

type EventDetailsDialogProps = {
  event: Event;
  onClose: () => void;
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
}: EventDetailsDialogProps) {
  const [copyStatus, setCopyStatus] = useState("");

  async function handleShare() {
    const url = new URL(window.location.href);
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
    <Modal className={`detail-modal ${styles.modal}`} titleId="detail-title" onClose={onClose}>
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
          <div>
            <CalendarDays size={19} />
            <span>
              <small>DATUM I VRIJEME</small>
              {formatDate(event.startsAt)}
            </span>
          </div>
          <div>
            <MapPin size={19} />
            <span>
              <small>LOKACIJA</small>
              {event.venue}
            </span>
          </div>
        </div>
        <button className="detail-back" type="button" onClick={onClose}>
          <ArrowLeft size={18} /> Natrag na pano
        </button>
      </div>
    </Modal>
  );
}
