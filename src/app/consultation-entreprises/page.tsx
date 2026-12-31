import { VitrineOfferPage, offerMetadata } from "@/components/vitrine/OfferPage";

export const metadata = offerMetadata("consultation-entreprises");

export default function Page() {
  return <VitrineOfferPage slug="consultation-entreprises" />;
}
