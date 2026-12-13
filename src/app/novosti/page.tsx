import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Što je novo? — Lokalbord",
  description: "Novosti i promjene na Lokalbordu.",
};

const updates = [
  {
    date: "2026-12-09",
    dateLabel: "9. 12. 2026.",
    title: "Više prostora za plakate",
    description: "Pano je na mobitelu pregledniji, a otvaranje događaja, dodavanje plakata i prebacivanje između panoa i popisa sada prate mekši prijelazi. Pano možeš približiti i udaljiti prstima.",
  },
  {
    date: "2026-12-09",
    dateLabel: "9. 12. 2026.",
    title: "Spremi događaj u kalendar",
    description: "Pronašao si nešto zanimljivo? U detaljima događaja dodirni datum i vrijeme te ga dodaj u svoj kalendar. Uredili smo i mobilni izbornik kako bi njegove opcije bilo lakše odabrati.",
  },
  {
    date: "2026-12-07",
    dateLabel: "7. 12. 2026.",
    title: "Lakše pregledavanje događaja na mobitelu",
    description: "Osim panoa, događaje sada možeš pregledati i kao popis te izdvojiti one koji su danas ili ovaj vikend. Na mobitelu su tu i kontrole za približavanje panoa, pregledniji detalji događaja i novi izbornik.",
  },
  {
    date: "2026-11-29",
    dateLabel: "29. 11. 2026.",
    title: "Pogledaj kako radi Lokalbord",
    description: "Novi kratki video pokazuje kako razgledati pano, otvoriti događaj i dodati svoj plakat. Pronađi ga na stranici Kako koristiti.",
  },
  {
    date: "2026-11-24",
    dateLabel: "24. 11. 2026.",
    title: "Lokalbord ima tamni način",
    description: "Sada možeš prebaciti pano u tamni način pomoću ikone na vrhu. Lokalbord će zapamtiti tvoj odabir.",
  },
  {
    date: "2026-11-24",
    dateLabel: "24. 11. 2026.",
    title: "Nedostaje neki događaj?",
    description: "Znaš za događaj kojeg nema na panou? Sada možeš kopirati ili podijeliti poruku i pozvati organizatora da doda svoj plakat.",
  },
  {
    date: "2026-11-24",
    dateLabel: "24. 11. 2026.",
    title: "Lakše pronađi nove i današnje događaje",
    description: "Na plakatima sada možeš vidjeti oznaku NOVO za događaje dodane od tvog zadnjeg posjeta i VEČERAS za one koji se održavaju danas.",
  },
  {
    date: "2026-11-23",
    dateLabel: "23. 11. 2026.",
    title: "Pošalji plakat ekipi",
    description: "Našao si nešto zanimljivo? Otvori plakat i klikni na Podijeli. Poveznicu možeš poslati ekipi, a otvorit će ih direktno na tom događaju.",
  },
  {
    date: "2026-11-22",
    dateLabel: "22. 11. 2026.",
    title: "Pano se brže učitava",
    description: "Plakati na panou sada se učitavaju u manjoj veličini, pa možeš brže pogledati što se događa u gradu.",
  },
  {
    date: "2026-11-10",
    dateLabel: "10. 11. 2026.",
    title: "Lakši unos vremena događaja",
    description: "Vrijeme se sada bira u razmacima od pet minuta, a završetak događaja postavlja se najmanje sat vremena nakon početka.",
  },
];

export default function NewsPage() {
  return (
    <main className="news-page">
      <div className="news-inner">
        <Link className="info-back" href="/">← Natrag na pano</Link>
        <header className="news-header">
          <div>
            <span>LOKALBORD / KUTINA</span>
            <h1>Što je novo?</h1>
          </div>
          <p>Male i velike promjene na Lokalbordu, na jednom mjestu.</p>
        </header>
        <div className="news-feed">
          {updates.map((update) => (
            <article className="news-entry" key={update.title}>
              <time dateTime={update.date}>{update.dateLabel}</time>
              <div>
                <h2>{update.title}</h2>
                <p>{update.description}</p>
              </div>
            </article>
          ))}
        </div>
        <nav className="info-nav" aria-label="Informacije o Lokalbordu">
          <Link href="/kako-koristiti">Kako koristiti</Link>
          <Link href="/uvjeti-koristenja">Uvjeti korištenja</Link>
          <Link href="/politika-privatnosti">Privatnost</Link>
        </nav>
      </div>
    </main>
  );
}
