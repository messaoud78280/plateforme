import { VitrineOfferPage, offerMetadata } from "@/components/vitrine/OfferPage";

export const metadata = offerMetadata("investisseurs-immobiliers");

export default function Page() {
  return <VitrineOfferPage slug="investisseurs-immobiliers" />;
}
