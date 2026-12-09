import { useRef, useState } from "react";
import { matchesEventListFilter, type EventListFilter } from "@/lib/event-list-filter";
import type { Event } from "@/lib/events";
import styles from "./event-list.module.css";

const filters: EventListFilter[] = ["Sve", "Danas", "Ovaj vikend"];

type Props = { events: Event[]; now: number; onSelect: (event: Event, origin: HTMLElement) => void; isLoading: boolean; loadError: boolean; visible: boolean; onRetry: () => void };

export function EventList({ events, now, onSelect, isLoading, loadError, visible, onRetry }: Props) {
  const [filter, setFilter] = useState<EventListFilter>("Sve");
  const resultsRef = useRef<HTMLDivElement>(null);
  const filtered = events.filter((event) => matchesEventListFilter(event, filter, now))
    .slice().sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  return (
    <main className={styles.list} aria-label="Popis događaja" data-visible={visible} inert={!visible}>
      <div className={styles.content}>
        <div className={styles.filters} role="group" aria-label="Filtriraj događaje">
          {filters.map((item) => <button key={item} type="button" aria-pressed={filter === item} onClick={() => { if (item !== filter && resultsRef.current) resultsRef.current.scrollTop = 0; setFilter(item); }}>{item}</button>)}
        </div>
        <div className={styles.results} ref={resultsRef}>
        <div className={styles.filterResults} key={filter}>
        {isLoading ? <p role="status">Učitavam događaje…</p> : loadError ? <div role="alert"><p>Događaji trenutačno nisu dostupni.</p><button className={styles.retry} type="button" onClick={onRetry}>Pokušaj ponovno</button></div> : filtered.length === 0 ? <p role="status">Nema događaja za odabrano razdoblje.</p> : (
          <ul className={styles.cards}>
            {filtered.map((event) => <li key={event.id}>
              <button type="button" className={styles.card} onClick={(click) => onSelect(event, click.currentTarget)}>
                {event.previewImage && <img src={event.previewImage} alt="" loading="lazy" />}
                <span><strong>{event.title}</strong><span>{event.dateLabel}</span><span>{event.venue}</span></span>
              </button>
            </li>)}
          </ul>
        )}
        </div>
        </div>
      </div>
    </main>
  );
}
