// Número uruguayo 093 607 770 -> formato internacional E.164 sin el 0 inicial: +598 93 607 770
export const WHATSAPP_NUMBER = "59893607770";
export const WHATSAPP_MESSAGE = "Hola, quiero consultar sobre un trabajo de corte láser.";

export function getWhatsappLink(): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;
}
