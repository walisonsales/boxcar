import { cleanPhoneDigits } from "./format";

/**
 * Envia uma mensagem de texto via WhatsApp Cloud API (Meta).
 * Requer o número do negócio configurado na API (whatsappApiPhone) e um
 * token de acesso. Sem isso, retorna false sem lançar erro.
 */
export async function sendWhatsAppMessage(opts: {
  accessToken: string;
  phoneNumberId: string;
  to: string;
  text: string;
}): Promise<boolean> {
  const { accessToken, phoneNumberId, to, text } = opts;
  if (!accessToken || !phoneNumberId || !to) return false;

  const recipient = cleanPhoneDigits(to);
  if (!recipient) return false;

  try {
    const res = await fetch(
      `https://graph.facebook.com/v23.0/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: recipient,
          type: "text",
          text: { body: text },
        }),
      },
    );
    return res.ok;
  } catch {
    return false;
  }
}
