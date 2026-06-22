import { GoogleGenAI, Modality } from "@google/genai";
import { apiStatus } from "./api-status";

let aiInstance: GoogleGenAI | null = null;

function getAIInstance() {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey.length > 5) {
      aiInstance = new GoogleGenAI({ apiKey });
    }
  }
  return aiInstance;
}

// Database configuration for persistent cache
const DB_NAME = 'MadagascarDesignerTTS';
const STORE_NAME = 'audioCache';
const DB_VERSION = 1;

// Initialize IndexedDB
const initDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

// Get from cache
const getFromCache = async (key: string): Promise<string | null> => {
  try {
    const db = await initDB();
    return new Promise((resolve) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(key);
      request.onsuccess = () => {
        if (request.result) {
          const blob = request.result as Blob;
          resolve(URL.createObjectURL(blob));
        } else {
          resolve(null);
        }
      };
      request.onerror = () => resolve(null);
    });
  } catch (e) {
    console.error("Cache read error:", e);
    return null;
  }
};

// Save to cache
const saveToCache = async (key: string, blob: Blob) => {
  try {
    const db = await initDB();
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    store.put(blob, key);
  } catch (e) {
    console.error("Cache write error:", e);
  }
};

// Fallback to browser-native TTS with high-quality voice selection
const browserFallback = (text: string, language: string = 'fr'): Promise<string> => {
  return new Promise((resolve) => {
    if (!window.speechSynthesis) {
      resolve("browser-tts-fallback");
      return;
    }

    // We can't return a URL for browser TTS, so we handle it in the component
    // but we can pre-configure the utterance here if needed or just signal fallback
    resolve("browser-tts-fallback");
  });
};

export async function generateSpeech(text: string, voice: 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr' = 'Zephyr', retries = 3): Promise<string> {
  const cacheKey = `${voice}:${text}`;
  
  // Check persistent cache first
  const cachedUrl = await getFromCache(cacheKey);
  if (cachedUrl) {
    return cachedUrl;
  }

  const ai = getAIInstance();
  if (!ai || !navigator.onLine || !apiStatus.isTtsApiHealthy) {
    if (!ai) console.warn("GEMINI_API_KEY is not configured. Falling back to browser TTS.");
    return "browser-tts-fallback";
  }

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-tts-preview",
        contents: [{ parts: [{ text: `Tu es un assistant vocal ultra expressif. Lis la phrase suivante en ajoutant des intonations très naturelles, de légères pauses, peut-être de très légers souffles ou petits rires discrets si le contexte s'y prête. Text: ${text}` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voice },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        const binaryString = atob(base64Audio);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }

        const wavHeader = new ArrayBuffer(44);
        const view = new DataView(wavHeader);
        view.setUint32(0, 0x52494646, false);
        view.setUint32(4, 36 + len, true);
        view.setUint32(8, 0x57415645, false);
        view.setUint32(12, 0x666d7420, false);
        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true);
        view.setUint16(22, 1, true);
        view.setUint32(24, 24000, true);
        view.setUint32(28, 24000 * 2, true);
        view.setUint16(32, 2, true);
        view.setUint16(34, 16, true);
        view.setUint32(36, 0x64617461, false);
        view.setUint32(40, len, true);

        const blob = new Blob([wavHeader, bytes], { type: 'audio/wav' });
        await saveToCache(cacheKey, blob);
        return URL.createObjectURL(blob);
      }
      throw new Error("No audio data");
    } catch (error: any) {
      const eMsg = error?.message || String(error);
      const isQuotaError = eMsg.includes('429') || eMsg.includes('RESOURCE_EXHAUSTED') || eMsg.includes('QUOTA');
      const isAuthError = eMsg.includes('400') || eMsg.includes('API_KEY_INVALID') || eMsg.includes('403') || eMsg.includes('API key not valid') || eMsg.includes('404') || eMsg.includes('NOT_FOUND');
      
      if (isQuotaError && attempt < retries) {
        // Exponential backoff: 2s, 4s, 8s...
        const delay = Math.pow(2, attempt + 1) * 1000;
        console.warn(`Quota hit, retrying in ${delay}ms (attempt ${attempt + 1})...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }

      if (isAuthError || isQuotaError) {
         apiStatus.markTtsAsFailed();
      }

      // If it's an auth error or quota error (or any other failure), fallback gracefully
      console.warn(`Gemini TTS failed (${eMsg}), falling back to browser TTS.`);
      return "browser-tts-fallback";
    }
  }
  return "browser-tts-fallback";
}
