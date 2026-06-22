import { GoogleGenAI } from "@google/genai";
import { apiStatus } from "./api-status";
import { YAHEngine } from "./yah-engine";
import { memoryEngine } from "./memory-engine";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase";

const MODEL_NAME = "gemini-3.1-pro-preview";

let aiInstance: GoogleGenAI | null = null;
let cachedBotConfig: any = null;

async function getBotConfig() {
  if (cachedBotConfig) return cachedBotConfig;
  try {
    const d = await getDoc(doc(db, 'config', 'bot'));
    if (d.exists()) {
      cachedBotConfig = d.data();
      return cachedBotConfig;
    }
  } catch (e) {
    console.error("Failed to load bot config", e);
  }
  return null;
}

function getAIInstance() {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey.length > 5) {
      aiInstance = new GoogleGenAI({ apiKey });
    }
  }
  return aiInstance;
}

export async function getChatResponse(
  message: string, 
  history: { role: string; text: string; image?: string }[],
  language: string = 'fr',
  image?: string
) {
  const ai = getAIInstance();
  
  const fallbackLogic = (msg: string) => {
    const kw = msg.toLowerCase();
    if (kw.includes("prix") || kw.includes("tarif")) {
      return "Nos tarifs débutent à 8 000 Ar/m² pour une prestation complète incluant la modélisation 3D immersive et les rendus photoréalistes. C'est le meilleur rapport qualité-prix du marché.";
    }
    if (kw.includes("3d") || kw.includes("visuel") || kw.includes("visite")) {
       return "L'immersion 3D est notre spécialité ! Avant de poser la première brique, vous pourrez vous promener virtuellement dans votre futur intérieur. Tout cela est inclus dans notre tarif de 8 000 Ar/m².";
    }
    if (kw.includes("construction") || kw.includes("chantier") || kw.includes("btp")) {
       return "Oui, nous ne faisons pas que dessiner ! Nous gérons la construction clé en main. Vous n'avez pas besoin de chercher d'autres prestataires, nous nous occupons de tout de A à Z.";
    }
    if (kw.includes("yah") || kw.includes("fondateur")) {
       return "YAH est notre fondateur passionné et visionnaire en architecture. Je suis sa fière assistante, prête à vous accompagner personnellement dans votre projet de vie.";
    }
    if (kw.includes("contact") || kw.includes("téléphone") || kw.includes("appeler")) {
       return "Je serais ravie d'organiser un échange. Vous pouvez joindre directement le cabinet au +261 34 04 999 99, ou via madesign.architect3d@gmail.com.";
    }
    return "Je suis toujours à votre écoute ! Que vous ayez besoin de plus d'informations sur notre architecture, nos visites 3D ou que vous vouliez entamer votre projet, n'hésitez pas à poser une autre question ou nous appeler directement au +261 34 04 999 99.";
  };

  if (!ai || !navigator.onLine || !apiStatus.isTextApiHealthy) {
    if (!ai) console.warn("[TURBO ENGINE] GEMINI_API_KEY is not configured. Running functional fallback.");
    else if (!navigator.onLine) console.warn("[TURBO ENGINE] Offline mode. Checking local memory...");
    
    const learnedResponse = await memoryEngine.recall(message);
    if (learnedResponse) {
       return learnedResponse;
    }
    return fallbackLogic(message);
  }

  const langName = language === 'mg' ? 'Malagasy' : language === 'en' ? 'Anglais' : 'Français';

  const botConfig = await getBotConfig();
  const turnCount = history.length;
  let customInstructions = botConfig?.instructions || "";
  
  if (turnCount < 10) {
    customInstructions += "\n\nRÈGLE OBLIGATOIRE DE CONVERSATION: Le client vient d'arriver ou la discussion est en cours (moins de 10 échanges). La longueur de tes réponses doit s'adapter à la question du client : fais des réponses courtes et directes pour les questions simples, mais n'hésite pas à fournir des explications longues et détaillées si la question le requiert. Centre-toi sur l'aménagement et les besoins du client (le climat est abordé seulement si le client en parle). Suggerer des options simples.";
  } else {
    customInstructions += "\n\nRÈGLE OBLIGATOIRE DE CONVERSATION: Vous êtes à un stade avancé de la discussion (plus de 10 échanges). Il est temps de convaincre activement le client. Fais une proposition forte incluant une offre de conception de maison ultra sécurisée, assistée par IA (maison intelligente), et protégeant efficacement contre les intempéries. Mets en valeur notre expertise et la qualité de notre approche architecturale haut de gamme.";
  }

  const systemInstruction = YAHEngine.getSystemInstruction(language, customInstructions);

  let finalSystemInstruction = systemInstruction;
  let finalMessage = message;

  if (message.startsWith("TRAINING_MODE_FORCE: ")) {
    finalMessage = message.replace("TRAINING_MODE_FORCE: ", "");
    finalSystemInstruction = `Tu es ARCHITECT MASTER AI en mode APPRENTISSAGE ACTIF. L'administrateur système est en train de te parler pour t'apprendre de nouvelles notions, règles ou pour vérifier tes capacités de conception (RAG).
    
    ACTION REQUISE :
    1. Analyse ce que l'administrateur vient de dire.
    2. Si c'est une nouvelle technique, montre que tu as bien compris.
    3. Si c'est une commande de mémorisation, résume ce que tu vas garder en mémoire.
    4. Réponds toujours avec enthousiasme, professionnalisme, et en tant que IA qui évolue et qui intègre cette connaissance au sein de tes capacités MADAGASCAR DESIGNER.`;
  }

  // Optimize history with YAHEngine to keep token limits low and latency Ultra-Fast
  const optimizedHistory = YAHEngine.optimizeHistoryForSpeed(history);

  // Convert history to Gemini format
  const contents = optimizedHistory.map(h => {
    const parts: any[] = [];
    if (h.image) {
      const mimeTypeMatch = h.image.match(/^data:(image\/[a-zA-Z+]+);base64,/);
      if (mimeTypeMatch) {
        parts.push({
          inlineData: {
            data: h.image.replace(/^data:image\/[a-zA-Z+]+;base64,/, ''),
            mimeType: mimeTypeMatch[1]
          }
        });
      }
    }
    // Remove prefix from history if present
    const cleanText = h.text.replace("TRAINING_MODE_FORCE: ", "");
    if (cleanText) {
      parts.push({ text: cleanText });
    }
    return {
      role: h.role === 'user' ? 'user' : 'model',
      parts
    };
  });
  
  const currentParts: any[] = [];
  if (image) {
    const mimeTypeMatch = image.match(/^data:(image\/[a-zA-Z+]+);base64,/);
    if (mimeTypeMatch) {
      currentParts.push({
        inlineData: {
          data: image.replace(/^data:image\/[a-zA-Z+]+;base64,/, ''),
          mimeType: mimeTypeMatch[1]
        }
      });
    }
  }
  if (finalMessage) {
    currentParts.push({ text: finalMessage });
  }
  
  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: [
        ...contents,
        { role: 'user', parts: currentParts }
      ],
      config: {
        systemInstruction: finalSystemInstruction,
      }
    });

    const responseText = response.text || "";
    
    // Asynchronously learn the Q&A pair in IndexedDB for ML-like offline recovery
    if (responseText && responseText.length > 0) {
      memoryEngine.learn(message, responseText).catch((e) => console.warn("Background learning failed:", e));
    }

    return responseText;
  } catch (error: any) {
    const eMsg = error?.message || String(error);
    if (eMsg.includes('QUOTA') || eMsg.includes('429') || eMsg.includes('RESOURCE_EXHAUSTED') || eMsg.includes('API_KEY_INVALID') || eMsg.includes('400') || eMsg.includes('403') || eMsg.includes('404') || eMsg.includes('NOT_FOUND') || eMsg.includes('API key not valid')) {
      apiStatus.markTextAsFailed();
    } else {
      console.error("Gemini Chat Error:", error);
    }
    // Turbo Engine Offline/Quota Fallback responses
    const learnedResponse = await memoryEngine.recall(message);
    if (learnedResponse) {
       return learnedResponse;
    }
    return fallbackLogic(message);
  }
}
