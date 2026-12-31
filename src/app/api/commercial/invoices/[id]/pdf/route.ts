import { NextResponse } from "next/server";
import { requireCommercialApiSession } from "@/lib/commercial/access";
import { generateInvoicePdfPreview } from "@/lib/commercial/invoices";
import {
  archiveIssuedInvoicePdf,
  invoiceNeedsOriginalPdf,
  readArchivedInvoicePdf,
} from "@/lib/commercial/invoice-archive";
import { prisma } from "@/lib/prisma";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const auth = await requireCommercialApiSession();
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { id } = await ctx.params;

  const invoice = await prisma.commercialInvoice.findFirst({
    where: { id, organizationId: auth.orgId },
    select: { id: true, status: true },
  });
  if (!invoice) {
    return NextResponse.json({ error: "Facture introuvable" }, { status: 404 });
  }

  if (invoiceNeedsOriginalPdf(invoice.status)) {
    try {
      const archived = await readArchivedInvoicePdf(auth.orgId, id);
      if (archived) {
        return pdfResponse(archived.buffer, archived.filename, "archived");
      }
      const stored = await archiveIssuedInvoicePdf({ orgId: auth.orgId, invoiceId: id });
      if (stored.ok) {
        const again = await readArchivedInvoicePdf(auth.orgId, id);
        if (again) {
          return pdfResponse(again.buffer, again.filename, "archived");
        }
      }
      return NextResponse.json(
        { error: stored.ok ? "Archive PDF illisible" : stored.error },
        { status: 503 },
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "Archive PDF indisponible";
      if (/CommercialInvoiceArchive|does not exist|P2021/i.test(message)) {
        const preview = await generateInvoicePdfPreview(auth.orgId, id);
        if (!preview) {
          return NextResponse.json({ error: "Facture introuvable" }, { status: 404 });
        }
        return pdfResponse(preview.buffer, preview.filename, "preview");
      }
      return NextResponse.json({ error: message }, { status: 503 });
    }
  }

  const preview = await generateInvoicePdfPreview(auth.orgId, id);
  if (!preview) {
    return NextResponse.json({ error: "Facture introuvable" }, { status: 404 });
  }
  return pdfResponse(preview.buffer, preview.filename, "preview");
}

function pdfResponse(buffer: Buffer, filename: string, kind: "archived" | "preview") {
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "X-Commercial-Pdf": "invoice",
      "X-Commercial-Pdf-Archive": kind,
    },
  });
}
