"use client";

import Link from "next/link";
import { analyticsConsentKey, readAnalyticsConsent, setPostHogConsent } from "@/lib/analytics";
import { useEffect, useRef, useState } from "react";
import { setConsentAvailable } from "@/lib/consent-ui";

const measurementId = "G-5FZ6JF79WL";
const consentKey = analyticsConsentKey;

declare global {
  interface Window {
    dataLayer: IArguments[];
    gtag: (...args: unknown[]) => void;
    [key: `ga-disable-${string}`]: boolean;
  }
}

export function AnalyticsConsent() {
  const [choice, setChoice] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [editing, setEditing] = useState(false);
  const editingRef = useRef(false);

  useEffect(() => {
    function syncConsent() {
      const stored = readAnalyticsConsent();
      setChoice(stored);
      setConsentAvailable(Boolean(stored) && !editingRef.current);
      setReady(true);
      applyConsent(stored === "accepted");
    }
    function handleStorage(event: StorageEvent) {
      if (event.key === consentKey || event.key === null) syncConsent();
    }
    function openSettings() {
      editingRef.current = true;
      setConsentAvailable(false);
      setEditing(true);
    }
    syncConsent();
    window.addEventListener("lokalbord-open-cookie-settings", openSettings);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("lokalbord-open-cookie-settings", openSettings);
      setConsentAvailable(false);
    };
  }, []);

  function loadAnalytics() {
    setPostHogConsent(true);
    window[`ga-disable-${measurementId}`] = false;
    if (window.gtag) {
      window.gtag("consent", "update", { analytics_storage: "granted" });
      return;
    }
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", measurementId);
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    document.head.appendChild(script);
  }

  function choose(value: "accepted" | "rejected") {
    try {
      localStorage.setItem(consentKey, value);
    } catch {
      // Still apply the choice for this tab when storage is unavailable.
    }
    setChoice(value);
    editingRef.current = false;
    setConsentAvailable(true);
    setEditing(false);
    applyConsent(value === "accepted");
  }

  function applyConsent(accepted: boolean) {
    if (accepted) {
      loadAnalytics();
    } else {
      setPostHogConsent(false);
      window[`ga-disable-${measurementId}`] = true;
      if (window.gtag) window.gtag("consent", "update", { analytics_storage: "denied" });
      document.cookie = "_ga=; Max-Age=0; path=/";
      document.cookie = `_ga_${measurementId.slice(2)}=; Max-Age=0; path=/`;
    }
  }

  if (!ready) return null;
  return (
    <>
      <button className="cookie-settings" onClick={() => { editingRef.current = true; setConsentAvailable(false); setEditing(true); }}>Postavke kolačića</button>
      {(!choice || editing) && (
        <aside className="cookie-banner" aria-label="Postavke kolačića">
          <p>Uz tvoju privolu koristimo Google Analytics za statistiku posjeta i PostHog za analizu korištenja, uključujući snimke interakcija na panou. Unosi u obrasce su maskirani. Više u <Link href="/politika-privatnosti">politici privatnosti</Link>.</p>
          <div>
            <button onClick={() => choose("accepted")}>Prihvati</button>
            <button onClick={() => choose("rejected")}>Odbij</button>
          </div>
        </aside>
      )}
    </>
  );
}
