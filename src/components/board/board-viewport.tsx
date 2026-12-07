import type { BoardNavigation } from "@/hooks/use-board-navigation";
import type { Event } from "@/lib/events";
import { BoardPoster } from "./board-poster";
import styles from "./board-controls.module.css";

type BoardViewportProps = {
  events: Event[];
  newPosterIds: ReadonlySet<string>;
  now: number;
  navigation: BoardNavigation;
  onSelect: (event: Event) => void;
  onAdd: () => void;
  isLoading: boolean;
  loadError: boolean;
  onRetry: () => void;
};

export function BoardViewport({ events, newPosterIds, now, navigation, onSelect, onAdd, isLoading, loadError, onRetry }: BoardViewportProps) {
  const { view, ready, viewportRef, pointerDown, pointerMove, pointerUp, pointerCancel, keyDown, zoom, resetView } = navigation;

  return (
    <main
      className="board-viewport"
      ref={viewportRef}
      tabIndex={0}
      onPointerDown={pointerDown}
      onPointerMove={pointerMove}
      onPointerUp={pointerUp}
      onPointerCancel={pointerCancel}
      onKeyDown={keyDown}
      aria-label="Pano događaja u Kutini. Povuci za pomicanje, skrolaj ili stisni prstima za zumiranje. Tipkovnica: strelice za pomicanje, plus i minus za zoom, 0 za prikaz cijelog panoa."
    >
      <div
        className="board-origin"
        style={{
          visibility: ready ? "visible" : "hidden",
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
        }}
      >
        {events.map((event) => (
          <BoardPoster
            key={`${event.id}:${event.previewImage ?? event.image ?? ""}`}
            event={event}
            isNew={newPosterIds.has(event.id)}
            now={now}
            scale={view.scale}
            onSelect={onSelect}
          />
        ))}
      </div>
      <p className={styles.hint}>Povuci za pomicanje · približi prstima za zumiranje</p>
      <div className={styles.controls} role="group" aria-label="Kontrole panoa" onPointerDown={(event) => event.stopPropagation()}>
        <button type="button" aria-label="Povećaj pano" onClick={() => zoom(1.3)}>+</button>
        <button type="button" aria-label="Smanji pano" onClick={() => zoom(1 / 1.3)}>−</button>
        <button type="button" aria-label="Prikaži cijeli pano" onClick={resetView}>⌂</button>
      </div>
      {isLoading && (
        <div className="board-loading" role="status" aria-label="Učitavam događaje">
          <div className="board-loading-posters" aria-hidden="true">
            <div />
            <div />
            <div />
          </div>
        </div>
      )}
      {!isLoading && loadError && (
        <div className="empty-board" role="alert">
          <p>Događaji trenutačno nisu dostupni.</p>
          <button type="button" onPointerDown={(event) => event.stopPropagation()} onClick={onRetry}>Pokušaj ponovno</button>
        </div>
      )}
      {!isLoading && !loadError && events.length === 0 && (
        <div className="empty-board" role="status">
          <p>Pano je prazan.</p>
          <button type="button" onPointerDown={(event) => event.stopPropagation()} onClick={onAdd}>
            Dodaj prvi plakat
          </button>
        </div>
      )}
    </main>
  );
}
