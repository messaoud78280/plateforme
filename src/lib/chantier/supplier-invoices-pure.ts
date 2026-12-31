/**
 * Constantes et helpers factures fournisseurs utilisables côté client.
 * Aucun accès Prisma.
 */
import type { SupplierInvoiceKind, SupplierInvoiceStatus } from "@prisma/client";
import { roundMoney } from "@/lib/commercial/money";

export type SupplierCostCategory =
  | "MATERIAL"
  | "EQUIPMENT"
  | "SUBCONTRACT"
  | "OTHER"
  | "UNCLASSIFIED";

export const SUPPLIER_INVOICE_CATEGORY_LABELS: Record<SupplierCostCategory, string> = {
  MATERIAL: "Matériaux",
  EQUIPMENT: "Matériel",
  SUBCONTRACT: "Sous-traitance",
  OTHER: "Autres",
  UNCLASSIFIED: "Non classé",
};

export const SUPPLIER_INVOICE_CATEGORIES: SupplierCostCategory[] = [
  "MATERIAL",
  "EQUIPMENT",
  "SUBCONTRACT",
  "OTHER",
  "UNCLASSIFIED",
];

export const SUPPLIER_INVOICE_STATUS_LABELS: Record<SupplierInvoiceStatus, string> = {
  DRAFT: "Brouillon",
  RECORDED: "Enregistrée",
  CANCELLED: "Annulée",
};

export const SUPPLIER_INVOICE_KIND_LABELS: Record<SupplierInvoiceKind, string> = {
  STANDARD: "Facture",
  CREDIT: "Avoir",
};

export function isRecordedSupplierInvoice(status: string): boolean {
  return status === "RECORDED";
}

export function classifySupplierCostCategory(
  extType: string | null | undefined,
): SupplierCostCategory {
  if (extType === "SUBCONTRACTOR") return "SUBCONTRACT";
  return "UNCLASSIFIED";
}

export function parseSupplierInvoiceCategory(raw: unknown): SupplierCostCategory {
  const v = String(raw ?? "").trim();
  if ((SUPPLIER_INVOICE_CATEGORIES as string[]).includes(v)) {
    return v as SupplierCostCategory;
  }
  return "UNCLASSIFIED";
}

/**
 * Réel d’un BC : facture si elle existe, sinon réception.
 * Ne jamais additionner les deux.
 */
export function resolvePurchaseActualHt(input: {
  recordedInvoiceHt: number;
  hasRecordedInvoice: boolean;
  receiptHt: number;
}): { actualHt: number; source: "invoice" | "receipt" | "none" } {
  if (input.hasRecordedInvoice) {
    return {
      actualHt: roundMoney(input.recordedInvoiceHt, 2),
      source: "invoice",
    };
  }
  if (input.receiptHt > 0.004) {
    return { actualHt: roundMoney(input.receiptHt, 2), source: "receipt" };
  }
  return { actualHt: 0, source: "none" };
}

/** HT signé : STANDARD ajoute, CREDIT retranche. */
export function signedSupplierInvoiceHt(kind: string, amountHt: number): number {
  const abs = Math.abs(roundMoney(amountHt, 2));
  return kind === "CREDIT" ? roundMoney(-abs, 2) : abs;
}

export type SupplierInvoiceDto = {
  id: string;
  projectId: string;
  projectTitle: string | null;
  purchaseOrderId: string | null;
  purchaseOrderNumber: string | null;
  supplierId: string;
  supplierName: string | null;
  supplierNumber: string;
  kind: SupplierInvoiceKind;
  kindLabel: string;
  status: SupplierInvoiceStatus;
  statusLabel: string;
  category: SupplierCostCategory;
  categoryLabel: string;
  invoiceDate: string;
  amountHt: number;
  amountVat: number;
  amountTtc: number;
  signedHt: number;
  notes: string | null;
};
