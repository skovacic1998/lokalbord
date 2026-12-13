import type { Metadata } from "next";
import { InfoPage } from "@/components/info/info-page";

export const metadata: Metadata = {
  title: "Video vodič — Lokalbord",
  description: "Pogledaj kratki video vodič i saznaj kako razgledati Lokalbord i dodati svoj plakat.",
};

export default function DemoPage() {
  return (
    <InfoPage title="Upoznaj Lokalbord" intro="Razgledaj pano i saznaj kako dodati svoj plakat.">
      <video
        className="demo-video"
        controls
        playsInline
        preload="none"
        poster="/demo-preview.jpg"
        width={1920}
        height={1080}
        aria-label="Video vodič za korištenje Lokalbord panoa"
      >
        <source src="https://lokalbord-demo.silviokovacicofficial.workers.dev/Lokalbord-Demo.mp4" type="video/mp4" />
        Tvoj preglednik ne podržava reprodukciju videa.
      </video>
      <p className="demo-video-note">Video traje 35 sekundi i možeš ga pogledati bez zvuka.</p>
    </InfoPage>
  );
}
