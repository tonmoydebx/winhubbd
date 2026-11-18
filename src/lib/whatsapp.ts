/** Digits-only international WhatsApp number (e.g. 8801700000000). */
export function normalizeWhatsAppNumber(raw: string | null | undefined) {
  const digits = String(raw ?? "").replace(/\D/g, "");
  if (!digits) return "";
  // BD local 01xxxxxxxxx → 8801xxxxxxxxx
  if (digits.startsWith("01") && digits.length === 11) {
    return `880${digits.slice(1)}`;
  }
  if (digits.startsWith("880")) return digits;
  return digits;
}

export function buildWhatsAppLink(phone: string, text: string) {
  const number = normalizeWhatsAppNumber(phone);
  if (!number) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

/**
 * Free wa.me drafts are editable by the sender. Order number only — never
 * put phones, emails, TrxID, amounts, items, or tokens here.
 */
export function buildPaymentProofWhatsAppText(input: { orderNumber: string }) {
  return [
    "Hello WinHub BD,",
    "",
    "I just submitted my payment proof.",
    `Order number: ${input.orderNumber}`,
    "",
    "Please check and verify it. Thank you.",
  ].join("\n");
}
