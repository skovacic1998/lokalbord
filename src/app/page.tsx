import { Lokalbord } from "@/components/lokalbord";
import type { Metadata } from "next";

export const metadata: Metadata = {
  description: "Otkrij što se događa u Kutini. Koncerti, kvizovi, sport i druga događanja na jednom panou. Besplatno dodaj i svoj događaj.",
  alternates: { canonical: "/" },
};

export default function Home() {
  return <Lokalbord />;
}
