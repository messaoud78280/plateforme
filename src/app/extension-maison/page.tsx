import { VitrineOfferPage, offerMetadata } from "@/components/vitrine/OfferPage";

export const metadata = offerMetadata("extension-maison");

export default function Page() {
  return <VitrineOfferPage slug="extension-maison" />;
}
