import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { isConsentAvailable, subscribeConsentUI } from "@/lib/consent-ui";
import { X } from "lucide-react";

const storageKey = "lokalbord-demo-dismissed";

export function DemoPrompt({ boardVisible }: { boardVisible: boolean }) {
  const consentAvailable = useSyncExternalStore(subscribeConsentUI, isConsentAvailable, () => false);
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!boardVisible || !consentAvailable || dismissed) return;

    try {
      if (localStorage.getItem(storageKey)) return;
    } catch {
      // The prompt remains usable when browser storage is unavailable.
    }

    const timer = window.setTimeout(() => setVisible(true), 4000);
    return () => window.clearTimeout(timer);
  }, [boardVisible, consentAvailable, dismissed]);

  function dismiss() {
    setVisible(false);
    setDismissed(true);
    try {
      localStorage.setItem(storageKey, "1");
    } catch {
      // Closing the prompt still works for this visit.
    }
  }

  if (!visible || !boardVisible || !consentAvailable) return null;

  return (
    <aside className="demo-prompt" aria-label="Upoznaj Lokalbord">
      <button className="demo-prompt-close" type="button" onClick={dismiss} aria-label="Zatvori poziv za video">
        <X size={17} />
      </button>
      <strong>Prvi put na Lokalbordu?</strong>
      <p>Pogledaj kako razgledati pano i dodati plakat.</p>
      <Link href="/demo" onClick={dismiss}>Pogledaj video <span aria-hidden="true">→</span></Link>
    </aside>
  );
}
