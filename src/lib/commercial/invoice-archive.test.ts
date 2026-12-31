import assert from "node:assert/strict";
import {
  invoiceNeedsOriginalPdf,
  issuedInvoicePdfStoragePath,
  sha256Hex,
} from "./invoice-archive";

assert.equal(invoiceNeedsOriginalPdf("DRAFT"), false);
assert.equal(invoiceNeedsOriginalPdf("ISSUED"), true);
assert.equal(invoiceNeedsOriginalPdf("PAID"), true);
assert.equal(invoiceNeedsOriginalPdf("CANCELLED"), true);

const hashA = sha256Hex(Buffer.from("facture-originale"));
const hashB = sha256Hex(Buffer.from("facture-originale"));
const hashC = sha256Hex(Buffer.from("facture-modifiee"));
assert.equal(hashA, hashB);
assert.notEqual(hashA, hashC);

const path = issuedInvoicePdfStoragePath({
  organizationId: "org-a",
  invoiceId: "inv-1",
  sha256: hashA,
});
assert.equal(path, `commercial/org-a/invoices/inv-1/issued-${hashA}.pdf`);
assert.equal(
  issuedInvoicePdfStoragePath({
    organizationId: "org-b",
    invoiceId: "inv-1",
    sha256: hashA,
  }).includes("org-b"),
  true,
);

console.log("invoice-archive helpers ok");
