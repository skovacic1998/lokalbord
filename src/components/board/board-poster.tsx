import { useState, type CSSProperties } from "react";
import { toBoardPixels } from "@/lib/board";
import { isEventToday, type Event } from "@/lib/events";
import { Poster } from "./poster";

type BoardPosterProps = {
  event: Event;
  isNew: boolean;
  now: number;
  scale: number;
  onSelect: (event: Event) => void;
};

function posterTilt(id: string) {
  let hash = 0;
  for (const char of id) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) | 0;
  return `${((hash >>> 0) % 181 - 90) / 100}deg`;
}

export function BoardPoster({ event, isNew, now, scale, onSelect }: BoardPosterProps) {
  const [size, setSize] = useState({ width: 160, height: 224 });
  const tonight = isEventToday(event, now);
  const badgeCount = Number(isNew) + Number(tonight);
  const badgeScale = Math.min(
    tonight ? 3 : 5.5,
    1 / scale,
    size.width / (tonight ? 44 : 28),
    size.height / (badgeCount * 13 + 2),
  );

  function imageLoaded(width: number, height: number) {
    const factor = Math.min(160 / width, 224 / height);
    setSize({ width: width * factor, height: height * factor });
  }

  return (
    <div className="poster-position" style={{
      left: toBoardPixels(event).x,
      top: toBoardPixels(event).y,
      "--poster-tilt": posterTilt(event.id),
    } as CSSProperties}>
      <div className="poster-hit-area" style={size} data-poster-id={event.id}>
        <div
          className="poster-frame"
          role="button"
          tabIndex={0}
          aria-label={`${isNew ? "Novo: " : ""}${tonight ? "Večeras: " : ""}${event.title}, ${event.dateLabel}, ${event.venue}`}
          onClick={(e) => {
            // Assistive technology can activate the poster without a pointer.
            if (e.detail === 0) {
              e.stopPropagation();
              onSelect(event);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSelect(event);
            }
          }}
        >
          <Poster event={event} image={event.previewImage ?? event.image} onImageLoad={imageLoaded} />
          {badgeCount > 0 && (
            <div className="poster-badges" aria-hidden="true" style={{ transform: `scale(${badgeScale})` }}>
              {isNew && <span className="poster-new">NOVO</span>}
              {tonight && <span className="poster-tonight">VEČERAS</span>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
