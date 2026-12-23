/**
 * Safe PDF download helper.
 * - If a Supabase Storage PDF URL exists, opens it safely in a new tab.
 * - Otherwise triggers browser print-to-PDF which renders Noto Sans Tamil
 *   Unicode characters accurately with zero font corruption.
 */
export function openOrPrintPdf(pdfUrl?: string | null): void {
  if (pdfUrl && /^https?:\/\//i.test(pdfUrl)) {
    window.open(pdfUrl, '_blank', 'noopener,noreferrer')
    return
  }
  window.print()
}
