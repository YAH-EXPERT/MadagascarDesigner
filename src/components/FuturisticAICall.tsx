import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MatrixBackground } from './MatrixBackground';
import { PhoneOff, Mic, MicOff, Volume2, VolumeX, Send, MessageSquare, Globe } from 'lucide-react';
import clsx from 'clsx';

interface FuturisticAICallProps {
  isSpeaking: boolean;
  isListening: boolean; 
  onEndCall: () => void;
  botName?: string;
  language: string | null;
  onSendMessage: (text: string) => void;
  onSelectLanguage: (lang: string) => void;
  onStopAudio?: () => void;
}

const SUGGESTIONS = {
  fr: ["Salut 👋", "Quels sont vos services ?", "Demande de devis 📝"],
  mg: ["Manao ahoana 👋", "Inona avy ny tolotra?", "Te hanao devis 📝"],
  en: ["Hello 👋", "What are your services?", "I need a quote 📝"]
};

export const FuturisticAICall: React.FC<FuturisticAICallProps> = ({ 
  isSpeaking, 
  isListening,
  onEndCall,
  botName = "YAH Assistant",
  language,
  onSendMessage,
  onSelectLanguage,
  onStopAudio
}) => {
  const [pulseSize, setPulseSize] = useState(1);
  const [inputText, setInputText] = useState("");
  const [isMicActive, setIsMicActive] = useState(false);
  const [transcript, setTranscript] = useState("");
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SpeechRecognition) return;

      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = language === 'en' ? 'en-US' : (language === 'mg' ? 'mg-MG' : 'fr-FR');

      recognition.onstart = () => setIsMicActive(true);
      
      recognition.onresult = (event: any) => {
        let finalTrans = '';
        let interimTrans = '';
        
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTrans += event.results[i][0].transcript;
          } else {
            interimTrans += event.results[i][0].transcript;
          }
        }
        
        setTranscript(interimTrans || finalTrans);
        
        if (finalTrans.trim()) {
          onSendMessage(finalTrans.trim());
          setTranscript('');
          setIsMicActive(false);
          recognition.stop();
        }
      };

      recognition.onerror = (event: any) => {
        setIsMicActive(false);
        if (event.error === 'no-speech') {
           // Ce n'est pas une vraie erreur, l'utilisateur a juste fini de parler ou pris du temps
           setTranscript(""); 
        } else if (event.error === 'not-allowed') {
           console.error("Speech recognition error:", event.error);
           setTranscript("Erreur: Accès micro refusé par le navigateur.");
           setTimeout(() => setTranscript(""), 4000);
        } else {
           console.error("Speech recognition error:", event.error);
           setTranscript(`Erreur: ${event.error}`);
           setTimeout(() => setTranscript(""), 4000);
        }
      };

      recognition.onend = () => {
        setIsMicActive(false);
      };

      recognitionRef.current = recognition;
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [language, onSendMessage]);

  const toggleMic = () => {
    if (!recognitionRef.current) {
      alert("Votre navigateur ne supporte pas la reconnaissance vocale. Utilisez le terminal texte.");
      return;
    }
    if (isMicActive) {
      recognitionRef.current.stop();
      setIsMicActive(false);
    } else {
      if (onStopAudio) onStopAudio(); // Couper le bot s'il parle
      try {
        recognitionRef.current.start();
      } catch(e) {}
    }
  };

  const handleSend = () => {
    if (inputText.trim()) {
      onSendMessage(inputText.trim());
      setInputText("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  };

  // Simulate audio visualizer pulsing
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isSpeaking) {
      interval = setInterval(() => {
        setPulseSize(1 + Math.random() * 0.4); // Pulse between 1x and 1.4x
      }, 100);
    } else {
      setPulseSize(1);
    }
    return () => clearInterval(interval);
  }, [isSpeaking]);

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      className="absolute inset-0 bg-[#000800] rounded-2xl overflow-hidden flex flex-col z-[100]"
    >
      {/* Matrix Digital Rain */}
      <MatrixBackground color="#8DB600" />
      
      {/* Vignette/Gradient overlay for depth */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(0,0,0,0.8)_100%)] pointer-events-none" />

      {/* Main Content */}
      <div className="relative z-10 flex flex-col items-center justify-between h-full p-6">
        
        {/* Header */}
        <div className="w-full flex items-center justify-center pt-4">
          <div className="flex items-center gap-2 bg-[#8DB600]/10 px-4 py-2 rounded-full border border-[#8DB600]/30 shadow-[0_0_15px_rgba(141,182,0,0.2)]">
            <div className={clsx("w-2 h-2 rounded-full", isSpeaking ? "bg-[#8DB600] animate-pulse" : "bg-white")}></div>
            <span className="text-[#8DB600] font-mono text-xs tracking-widest uppercase">
              {isSpeaking ? "Liaison neuronale active" : "En écoute"}
            </span>
          </div>
        </div>

        {/* Central Orb / Visualizer */}
        <div className="relative flex items-center justify-center flex-1">
          {/* Animated rings */}
          {[...Array(3)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute border border-[#8DB600]/20 rounded-full"
              animate={{
                width: isSpeaking ? [120 + i * 40, 160 + i * 50, 120 + i * 40] : 120 + i * 40,
                height: isSpeaking ? [120 + i * 40, 160 + i * 50, 120 + i * 40] : 120 + i * 40,
                rotate: [0, 180, 360],
                borderWidth: isSpeaking ? [1, 3, 1] : 1
              }}
              transition={{
                duration: 3 + i,
                repeat: Infinity,
                ease: "linear"
              }}
            />
          ))}

          {/* Central Glowing Core */}
          <motion.div 
            className="w-24 h-24 rounded-full bg-[radial-gradient(circle_at_center,#8DB600_0%,#39FF14_50%,transparent_100%)] shadow-[0_0_50px_#8DB600]"
            animate={{ scale: pulseSize }}
            transition={{ type: 'spring', damping: 10, stiffness: 100 }}
          >
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-[#000800] font-bold text-2xl">YAH</span>
            </div>
          </motion.div>
        </div>

        {/* Status Text / Suggestions */}
        <div className="text-center mb-6 w-full max-w-sm">
          <h3 className="text-[#8DB600] font-sans font-medium text-xl tracking-wide shadow-none drop-shadow-[0_0_8px_rgba(141,182,0,0.8)]">
            {botName}
          </h3>
          <p className="text-[#8DB600]/60 font-mono text-xs mt-1 mb-4 h-4 overflow-hidden text-ellipsis whitespace-nowrap">
            {transcript ? `> ${transcript}` : (isSpeaking ? "Transmission audio en cours..." : (language ? "En attente de votre instruction..." : "Initialisation linguistique requise..."))}
          </p>

          {!language ? (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col gap-2 bg-[#8DB600]/5 border border-[#8DB600]/20 p-3 rounded-xl backdrop-blur-sm"
            >
              <div className="flex items-center justify-center gap-2 text-[#8DB600] text-[10px] uppercase font-bold tracking-widest mb-1">
                <Globe size={12} />
                <span>Langue / Teny / Language</span>
              </div>
              <div className="flex gap-2 justify-center">
                <button onClick={() => onSelectLanguage('mg')} className="px-3 py-1.5 rounded-lg border border-[#8DB600]/40 text-[#8DB600] text-[10px] font-mono hover:bg-[#8DB600] hover:text-[#000800] transition-colors">Malagasy</button>
                <button onClick={() => onSelectLanguage('fr')} className="px-3 py-1.5 rounded-lg border border-[#8DB600]/40 text-[#8DB600] text-[10px] font-mono hover:bg-[#8DB600] hover:text-[#000800] transition-colors">Français</button>
                <button onClick={() => onSelectLanguage('en')} className="px-3 py-1.5 rounded-lg border border-[#8DB600]/40 text-[#8DB600] text-[10px] font-mono hover:bg-[#8DB600] hover:text-[#000800] transition-colors">English</button>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-wrap gap-2 justify-center"
            >
              {SUGGESTIONS[language as keyof typeof SUGGESTIONS]?.map((sug, i) => (
                <button
                  key={i}
                  onClick={() => onSendMessage(sug)}
                  className="px-3 py-1 rounded-full border border-[#8DB600]/30 bg-[#8DB600]/10 text-[#8DB600] text-[10px] font-mono hover:bg-[#8DB600]/30 transition-colors whitespace-nowrap"
                >
                  {sug}
                </button>
              ))}
            </motion.div>
          )}
        </div>

        {/* Action Controls & Terminal Input */}
        <div className="w-full flex flex-col items-center gap-4">
          
          {/* Circular Call Controls */}
          <div className="flex items-center justify-center gap-6">
            <motion.button
              onClick={toggleMic}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              className={clsx(
                "w-10 h-10 rounded-full border flex items-center justify-center transition-colors",
                isMicActive 
                  ? "border-red-500 bg-red-500/20 text-red-500 shadow-[0_0_15px_rgba(239,68,68,0.3)] animate-pulse" 
                  : "border-[#8DB600]/30 bg-[#8DB600]/10 text-[#8DB600] hover:bg-[#8DB600]/20"
              )}
              title={isMicActive ? "Désactiver le micro" : "Activer le micro"}
            >
              {isMicActive ? <Mic size={18} /> : <MicOff size={18} />}
            </motion.button>
            
            <motion.button
              onClick={onEndCall}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              className="w-14 h-14 rounded-full bg-red-500/20 hover:bg-red-500 flex items-center justify-center text-red-500 hover:text-white border border-red-500 transition-colors shadow-[0_0_20px_rgba(239,68,68,0.3)]"
              title="Raccrocher"
            >
              <PhoneOff size={24} />
            </motion.button>

            <motion.button
              onClick={() => onStopAudio && onStopAudio()}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              className={clsx(
                "w-10 h-10 rounded-full border flex items-center justify-center transition-colors",
                isSpeaking 
                  ? "border-[#8DB600] bg-[#8DB600]/20 text-[#8DB600] shadow-[0_0_15px_rgba(141,182,0,0.3)]" 
                  : "border-gray-500/30 bg-gray-500/10 text-gray-500 hover:bg-gray-500/20"
              )}
              title="Couper la voix du bot"
            >
              {isSpeaking ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </motion.button>
          </div>

          {/* Text Input Terminal module */}
          <div className="w-full max-w-sm relative group mt-2">
            <MessageSquare size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8DB600]/50" />
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={!language || isSpeaking}
              placeholder={language ? "Terminal TEXT> ..." : "Sélect. langue requise"}
              className="w-full bg-[#8DB600]/5 border border-[#8DB600]/30 rounded-xl py-2.5 pl-9 pr-10 text-xs font-mono text-[#8DB600] placeholder-[#8DB600]/40 focus:outline-none focus:border-[#8DB600] focus:bg-[#8DB600]/10 transition-all disabled:opacity-50"
            />
            <button
              onClick={handleSend}
              disabled={!inputText.trim() || !language || isSpeaking}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 bg-[#8DB600]/20 text-[#8DB600] rounded-lg flex items-center justify-center hover:bg-[#8DB600] hover:text-[#000800] transition-colors disabled:opacity-50"
            >
              <Send size={12} />
            </button>
          </div>
        </div>

      </div>
    </motion.div>
  );
};
