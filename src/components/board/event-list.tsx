import { useState } from "react";
import { matchesEventListFilter, type EventListFilter } from "@/lib/event-list-filter";
import type { Event } from "@/lib/events";
import styles from "./event-list.module.css";

const filters: EventListFilter[] = ["Sve", "Danas", "Ovaj vikend"];

type Props = { events: Event[]; now: number; onSelect: (event: Event) => void; isLoading: boolean; loadError: boolean; visible: boolean; onRetry: () => void };

export function EventList({ events, now, onSelect, isLoading, loadError, visible, onRetry }: Props) {
  const [filter, setFilter] = useState<EventListFilter>("Sve");
  const filtered = events.filter((event) => matchesEventListFilter(event, filter, now))
    .slice().sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  return (
    <main className={styles.list} aria-label="Popis događaja" hidden={!visible}>
      <div className={styles.content}>
        <div className={styles.filters} role="group" aria-label="Filtriraj događaje">
          {filters.map((item) => <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>)}
        </div>
        <div className={styles.results}>
        {isLoading ? <p role="status">Učitavam događaje…</p> : loadError ? <div role="alert"><p>Događaji trenutačno nisu dostupni.</p><button className={styles.retry} type="button" onClick={onRetry}>Pokušaj ponovno</button></div> : filtered.length === 0 ? <p role="status">Nema događaja za odabrano razdoblje.</p> : (
          <ul className={styles.cards}>
            {filtered.map((event) => <li key={event.id}>
              <button type="button" className={styles.card} onClick={() => onSelect(event)}>
                {(event.previewImage || event.image) && <img src={event.previewImage || event.image} alt="" loading="lazy" />}
                <span><strong>{event.title}</strong><span>{event.dateLabel}</span><span>{event.venue}</span></span>
              </button>
            </li>)}
          </ul>
        )}
        </div>
      </div>
    </main>
  );
}
