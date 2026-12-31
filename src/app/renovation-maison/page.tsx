import { VitrineOfferPage, offerMetadata } from "@/components/vitrine/OfferPage";

export const metadata = offerMetadata("renovation-maison");

export default function Page() {
  return <VitrineOfferPage slug="renovation-maison" />;
}
