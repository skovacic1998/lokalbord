import { useState } from "react";
import type { Event } from "@/lib/events";

type PosterProps = {
  event: Event;
  image?: string;
  onImageLoad?: (width: number, height: number) => void;
};

export function Poster({ event, image = event.image, onImageLoad }: PosterProps) {
  return image
    ? <PosterImage key={image} event={event} image={image} onImageLoad={onImageLoad} />
    : <PosterFallback event={event} />;
}

function PosterImage({ event, image, onImageLoad }: PosterProps & { image: string }) {
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");
  if (status === "error") return <PosterFallback event={event} />;

  return (
    <div className={`poster-art${status === "loading" ? " poster-image-loading" : ""}`} aria-busy={status === "loading"}>
      {/* Source artwork is always shown in full, including local blob previews. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="poster-upload"
        src={image}
        alt={`Plakat: ${event.title}`}
        draggable={false}
        onLoad={(e) => {
          const { naturalWidth, naturalHeight } = e.currentTarget;
          if (!naturalWidth || !naturalHeight) {
            setStatus("error");
            return;
          }
          onImageLoad?.(naturalWidth, naturalHeight);
          setStatus("loaded");
        }}
        onError={() => setStatus("error")}
      />
    </div>
  );
}

function PosterFallback({ event }: { event: Event }) {
  return (
    <div className="poster-art">
      <div className="poster-top">
        <span>{event.eyebrow}</span>
        <span className="poster-mark">✳</span>
      </div>
      <div className="poster-graphic" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className="poster-bottom">
        <strong>{event.title}</strong>
        <div className="poster-rule" />
        <span>{event.dateLabel}</span>
        <small>{event.venue}</small>
      </div>
    </div>
  );
}
