import { GoogleGenAI, Modality } from "@google/genai";

let aiInstance: GoogleGenAI | null = null;

function getAIInstance() {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      aiInstance = new GoogleGenAI({ apiKey, fetch: window.fetch.bind(window) });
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

// Fallback to browser-native TTS
const browserFallback = (text: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    if (!window.speechSynthesis) {
      reject(new Error("Browser TTS not supported"));
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'fr-FR'; // Default to French
    utterance.rate = 0.9; // Slightly slower for clarity
    utterance.pitch = 1.0;

    // We can't easily get a URL for browser TTS, so we'll return a special string
    // that the component can handle, or just resolve immediately.
    // However, the current architecture expects a URL.
    // Let's try to find a way to make it work or just resolve a dummy URL.
    resolve("browser-tts-fallback");
  });
};

export async function generateSpeech(text: string, voice: 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr' = 'Kore', retries = 3): Promise<string> {
  const cacheKey = `${voice}:${text}`;
  
  // Check persistent cache first
  const cachedUrl = await getFromCache(cacheKey);
  if (cachedUrl) {
    return cachedUrl;
  }

  const ai = getAIInstance();
  if (!ai) {
    console.warn("GEMINI_API_KEY is not configured. Falling back to browser TTS.");
    return "browser-tts-fallback";
  }

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: text }] }],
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
      const isQuotaError = error?.message?.includes('429') || error?.message?.includes('RESOURCE_EXHAUSTED') || error?.message?.includes('QUOTA');
      
      if (isQuotaError && attempt < retries) {
        // Exponential backoff: 2s, 4s, 8s...
        const delay = Math.pow(2, attempt + 1) * 1000;
        console.warn(`Quota hit, retrying in ${delay}ms (attempt ${attempt + 1})...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }

      if (isQuotaError) {
        console.warn("Gemini TTS Quota exceeded, falling back to browser TTS.");
        return "browser-tts-fallback";
      }
      throw error;
    }
  }
  return "browser-tts-fallback";
}
