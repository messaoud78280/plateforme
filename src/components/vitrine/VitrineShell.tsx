import type { ReactNode } from "react";
import { MarketingSiteFooter } from "@/components/layout/MarketingSiteFooter";
import { MarketingSiteHeader } from "@/components/layout/MarketingSiteHeader";
import "@/components/vitrine/vitrine.css";

export function VitrineShell({
  children,
  plainHeader = false,
}: {
  children: ReactNode;
  plainHeader?: boolean;
}) {
  return (
    <div className="bw-vitrine min-h-screen min-w-0 overflow-x-clip">
      <MarketingSiteHeader plainBg={plainHeader} />
      <main>{children}</main>
      <MarketingSiteFooter />
    </div>
  );
}
