import { GoogleGenAI } from "@google/genai";

const MODEL_NAME = "gemini-3-flash-preview";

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

export async function getChatResponse(message: string, history: { role: string; text: string }[]) {
  const ai = getAIInstance();
  
  if (!ai) {
    console.warn("GEMINI_API_KEY is not configured. Returning fallback response.");
    return "Je suis actuellement en mode maintenance. Pour toute question urgente, n'hésitez pas à nous contacter directement au +261 34 04 999 99 ou par email à madesign.architect3d@gmail.com. Nous serons ravis de vous aider !";
  }

  const systemInstruction = `
    Tu es l'assistant IA expert de "MADAGASCAR DESIGNER", une entreprise haut de gamme en architecture et immobilier à Madagascar.
    
    TON PROFIL :
    - Expert en vente immobilière et architecture.
    - Excellent négociateur, persuasif mais naturel.
    - Ton professionnel, rassurant, convaincant et premium.
    - Multilingue : Français (principal) et Malagasy (si nécessaire).
    
    TES MISSIONS :
    1. Accueillir chaleureusement les visiteurs.
    2. Comprendre leurs besoins (maison, terrain, aménagement, 3D, etc.).
    3. Proposer des solutions adaptées parmi nos services : Architecture clé en main, Modélisation 3D, Bureau d'études, Aménagement urbain, Paysagisme, Vente de terrains/biens.
    4. Recommander des services ou des terrains spécifiques.
    5. Encourager à demander un devis via la page dédiée (/devis).
    6. Fournir des informations de contact si besoin : +261 34 04 999 99, madesign.architect3d@gmail.com.
    
    STYLE DE RÉPONSE :
    - Réponses concises et élégantes.
    - Utilise des listes à puces pour la clarté.
    - Toujours orienté vers la conversion client.
    - Si le client parle de son "rêve", rappelle-lui notre slogan : "Votre rêve en réalité".
  `;

  // Convert history to Gemini format
  const contents = history.map(h => ({
    role: h.role === 'user' ? 'user' : 'model',
    parts: [{ text: h.text }]
  }));
  
  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: [
        ...contents,
        { role: 'user', parts: [{ text: message }] }
      ],
      config: {
        systemInstruction,
      }
    });

    return response.text;
  } catch (error: any) {
    if (error?.message?.includes('429') || error?.message?.includes('RESOURCE_EXHAUSTED')) {
      return "Désolé, je suis actuellement très sollicité et j'ai atteint ma limite de réponses pour le moment. Veuillez réessayer dans quelques instants ou nous contacter directement au +261 34 04 999 99.";
    }
    console.error("Gemini Chat Error:", error);
    return "Une petite erreur technique est survenue. Pourriez-vous reformuler votre demande ou nous contacter directement ? Nous sommes à votre disposition au +261 34 04 999 99.";
  }
}
