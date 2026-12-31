import { VitrineOfferPage, offerMetadata } from "@/components/vitrine/OfferPage";

export const metadata = offerMetadata("renovation-appartement");

export default function Page() {
  return <VitrineOfferPage slug="renovation-appartement" />;
}
