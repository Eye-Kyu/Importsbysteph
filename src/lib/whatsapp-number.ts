// Plain module (client-safe). Steph's WhatsApp in international format, no +.
export const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP || '254708995921'

/** wa.me click-to-chat link; defaults to Steph's number. */
export function waTo(phone: string, text: string) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
}
