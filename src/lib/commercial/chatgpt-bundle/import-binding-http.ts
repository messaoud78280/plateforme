import { NextResponse } from "next/server";
import { QuoteImportBindingError } from "@/lib/commercial/chatgpt-bundle/import-binding";

export function quoteImportBindingErrorResponse(error: unknown): NextResponse | null {
  if (!(error instanceof QuoteImportBindingError)) return null;
  return NextResponse.json(
    {
      ok: false,
      error: error.message,
      code: error.code,
      preview: error.preview,
    },
    { status: error.status },
  );
}
