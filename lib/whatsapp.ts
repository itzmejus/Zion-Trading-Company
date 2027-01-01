/**
 * Digits WhatsApp expects: country code + number. Indian mobile numbers may be
 * typed without the country code. Returns null if the number is not usable.
 */
export function whatsappDigits(input: string): string | null {
  const trimmed = input.trim()
  let digits = trimmed.replace(/\D/g, "")
  const isInternational = trimmed.startsWith("+") || digits.startsWith("00")
  digits = digits.replace(/^0+/, "")

  if (!isInternational && /^[6-9]\d{9}$/.test(digits)) return `91${digits}`
  return /^\d{11,15}$/.test(digits) ? digits : null
}

export function whatsappUrl(digits: string, message?: string): string {
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ""}`
}
