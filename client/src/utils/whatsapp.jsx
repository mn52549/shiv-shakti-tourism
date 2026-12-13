
import api from "../services/api";

let cachedWhatsAppNumber = "";

export async function getWhatsAppNumber() {
  if (cachedWhatsAppNumber) {
    return cachedWhatsAppNumber;
  }

  try {
    const response = await api.get("/public/branding");

    cachedWhatsAppNumber =
      response.data.branding?.whatsapp || "";

    return cachedWhatsAppNumber;
  } catch (error) {
    console.error("Unable to load WhatsApp number:", error);
    return "";
  }
}

export function openWhatsApp(number, message) {
  const cleanNumber = String(number || "").replace(/\D/g, "");

  if (!cleanNumber) {
    alert("WhatsApp contact number is not configured.");
    return;
  }

  const url = `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;

  window.open(url, "_blank", "noopener,noreferrer");
}
