import "server-only";
import type { Language } from "@/lib/options";

// Voix neuronales Azure. L'arabe et la darija utilisent la voix marocaine.
const VOICES: Record<Language, { locale: string; name: string }> = {
  FR: { locale: "fr-FR", name: "fr-FR-DeniseNeural" },
  AR: { locale: "ar-MA", name: "ar-MA-MounaNeural" },
  DARIJA: { locale: "ar-MA", name: "ar-MA-MounaNeural" },
  EN: { locale: "en-US", name: "en-US-JennyNeural" },
};

const escapeXml = (text: string) => text.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** MP3 de la question, ou null (non configuré ou indisponible) : le navigateur prend le relais. */
export async function synthesize(text: string, language: Language): Promise<ArrayBuffer | null> {
  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION?.trim().toLowerCase();
  if (!key || !region || !/^[a-z0-9]+$/.test(region)) return null;
  const voice = VOICES[language];
  try {
    const response = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": key,
        "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
        "User-Agent": "mo9ablati",
      },
      body: `<speak version="1.0" xml:lang="${voice.locale}"><voice name="${voice.name}">${escapeXml(text.slice(0, 1000))}</voice></speak>`,
      signal: AbortSignal.timeout(10_000),
    });
    if (response.ok) return await response.arrayBuffer();
    console.error(`Azure Speech : erreur ${response.status}`);
  } catch (error) {
    console.error("Azure Speech injoignable", error);
  }
  return null;
}
