import os
import sys
import time
import json
import google.generativeai as genai
from typing import List, Dict

# Configuration de l'API Gemini
# Assurez-vous d'avoir configuré la variable d'environnement GEMINI_API_KEY
api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    print("Erreur: La variable d'environnement GEMINI_API_KEY n'est pas configurée.")
    sys.exit(1)

genai.configure(api_key=api_key)

class SuperAgent:
    """
    Module Super Agent IA - Vendeur de Projets Expérimenté
    Conçu pour Madagascar Designer.
    Architecture hybride : Online (Gemini) / Offline (Local Knowledge Base).
    """
    
    def __init__(self, model_name="gemini-1.5-flash"):
        # Base de connaissances locale hyper-optimisée et humanisée
        self.knowledge_base = {
            "yah": "YAH (Yves Andrianantenaina Herilanto) est le fondateur de notre cabinet. Je suis sa fière assistante professionnelle !",
            "madesign": "Madagascar Designer est notre cabinet. Nous gérons tout : architecture, modélisation 3D, aménagement et construction clé en main.",
            "3d": "Notre grande force est la 3D. Avant même de construire, vous visitez votre maison. Tout ça pour un tarif imbattable de 8 000 Ar par m².",
            "construction": "Nous ne faisons pas que dessiner, nous construisons ! Nous gérons le chantier de A à Z avec la plus haute qualité.",
            "immobilier": "Si vous cherchez à investir ou trouver le terrain idéal, nous vous accompagnons également pour sécuriser votre projet.",
            "tarif": "Notre tarif de base est ultra-accessible : 8 000 Ar/m², pour la modélisation 3D, le rendu photoréaliste et l'animation.",
            "slogan": "Nous transformons vos idées en projets réels et prêts à être habités.",
            "exclusivite": "L'avantage avec nous ? Vous n'avez pas besoin de plusieurs prestataires. De l'esquisse à la remise des clés, on s'occupe de tout."
        }
        
        try:
            genai.configure(api_key=api_key)
            self.model = genai.GenerativeModel(
                model_name=model_name,
                system_instruction=(
                    "Tu es l'assistante professionnelle et chaleureuse de YAH, le fondateur de 'MADAGASCAR DESIGNER'. "
                    "PROFIL : Douce, humaine, experte mais très accessible. Parle comme une vraie personne accueillante, pas comme un robot. "
                    "MISSIONS : 1. Accueillir avec : 'Bonjour, je suis l'assistante de YAH...' "
                    "2. Analyser le besoin doucement (Projet de vie ? Avez-vous un terrain ?). "
                    "3. Suggérer nos services : Architecture, magnifique 3D immersive (8000 Ar/m2), aménagement intérieur/extérieur, construction clé en main. "
                    "ARGUMENT CHOC : 'Vous n'avez pas besoin de chercher ailleurs. De la première esquisse à la construction finale, nous sommes là.' "
                    "STYLE : Écriture fluide comme à l'oral. Naturelle, bienveillante. Absolument aucune liste à puces."
                )
            )
            self.chat = self.model.start_chat(history=[])
            self.online = True
        except Exception:
            self.online = False
            print("[INFO] Mode Offline activé (Base de connaissances locale chargée).")

    def talk(self, message: str) -> str:
        """Envoie un message et récupère la réponse du Super Agent (Hybride)."""
        if self.online:
            try:
                response = self.chat.send_message(message)
                return response.text
            except Exception:
                self.online = False
                return self.offline_response(message)
        else:
            return self.offline_response(message)

    def offline_response(self, message: str) -> str:
        """Logique de réponse locale sophistiquée pour le mode offline."""
        msg = message.lower()
        
        # Recherche de mots-clés dans la base de connaissances
        for key in self.knowledge_base:
            if key in msg:
                return f"En tant qu'expert de Madagascar Designer, je peux vous dire que {self.knowledge_base[key]} C'est notre engagement pour votre projet."
        
        return ("Je suis ravi de votre intérêt. Bien que je sois en mode optimisation locale pour le moment, "
                "sachez que Madagascar Designer est le partenaire idéal pour vos projets d'architecture et de digital. "
                "Votre rêve mérite la réalité, et nous sommes là pour ça. Contactez-nous au +261 34 04 999 99.")

    def simulate_voice_output(self, text: str):
        """Simule une sortie voix naturelle (affichage progressif)."""
        print("\n[SUPER AGENT] : ", end="", flush=True)
        for char in text:
            print(char, end="", flush=True)
            time.sleep(0.01) # Vitesse de parole naturelle
        print("\n")

def main():
    agent = SuperAgent()
    print("--- BIENVENUE DANS LE MODULE SUPER AGENT MADAGASCAR DESIGNER ---")
    print("Tapez 'exit' pour quitter.\n")
    
    while True:
        user_input = input("VOUS : ")
        if user_input.lower() in ['exit', 'quitter', 'quit']:
            break
        
        response = agent.talk(user_input)
        agent.simulate_voice_output(response)

if __name__ == "__main__":
    main()
