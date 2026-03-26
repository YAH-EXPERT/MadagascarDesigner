import { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send, X, Minimize2, Maximize2, User, Bot, Loader2, Sparkles, Play } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { getChatResponse } from '../services/gemini';
import { usePresentation } from '../App';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Message {
  role: 'user' | 'bot';
  text: string;
}

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    { role: 'bot', text: "Bonjour ! Je suis l'assistant expert de MADAGASCAR DESIGNER. Comment puis-je vous aider à réaliser votre rêve architectural ou immobilier aujourd'hui ?" }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { isPresentationActive, setIsPresentationActive } = usePresentation();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  if (isPresentationActive) return null;

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setIsLoading(true);

    try {
      const history = messages.map(m => ({
        role: m.role === 'user' ? 'user' : 'model',
        text: m.text
      }));
      
      // Send message to WhatsApp automatically
      fetch('/api/send-chat-whatsapp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: userMessage, history }),
      }).catch(err => console.error("Failed to send to WhatsApp:", err));

      const botResponse = await getChatResponse(userMessage, history);
      setMessages(prev => [...prev, { role: 'bot', text: botResponse || "Désolé, je n'ai pas pu générer de réponse." }]);
    } catch (error) {
      console.error('Chatbot error:', error);
      setMessages(prev => [...prev, { role: 'bot', text: "Une erreur est survenue. Veuillez nous contacter directement au +261 34 04 999 99." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[60]">
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            initial={{ scale: 0, rotate: -45 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0, rotate: 45 }}
            onClick={() => setIsOpen(true)}
            className="w-16 h-16 bg-brand-green text-brand-dark rounded-full shadow-2xl flex items-center justify-center hover:scale-110 transition-transform group"
          >
            <MessageSquare size={28} className="group-hover:rotate-12 transition-transform" />
            <span className="absolute -top-2 -right-2 w-5 h-5 bg-brand-dark text-brand-green text-[8px] md:text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-brand-green">1</span>
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ 
              opacity: 1, 
              y: 0, 
              scale: 1,
              height: isMinimized ? 'auto' : '500px'
            }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            className="w-[350px] md:w-[400px] bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col border border-black/5"
          >
            {/* Header */}
            <div className="bg-brand-dark p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-brand-green rounded-xl flex items-center justify-center">
                  <Bot size={24} className="text-brand-dark" />
                </div>
                <div>
                  <h3 className="text-white font-bold text-xs md:text-sm leading-none">Assistant Expert</h3>
                  <span className="text-brand-green text-[8px] md:text-[10px] font-bold uppercase tracking-widest">En ligne</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setIsMinimized(!isMinimized)}
                  className="p-1.5 text-gray-400 hover:text-white transition-colors"
                >
                  {isMinimized ? <Maximize2 size={18} /> : <Minimize2 size={18} />}
                </button>
                <button 
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 text-gray-400 hover:text-white transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Chat Area */}
            {!isMinimized && (
              <>
                <div className="flex-grow overflow-y-auto p-6 space-y-4 bg-brand-light/50">
                  {/* Immersive Presentation Button */}
                  <motion.button
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    onClick={() => {
                      setIsOpen(false);
                      setTimeout(() => {
                        setIsPresentationActive(true);
                      }, 300);
                    }}
                    className="w-full bg-gradient-to-r from-brand-dark to-brand-green/80 p-4 rounded-2xl flex items-center justify-between group hover:scale-[1.02] transition-all shadow-lg mb-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-brand-green rounded-xl flex items-center justify-center group-hover:rotate-12 transition-transform">
                        <Sparkles className="text-brand-dark" size={20} />
                      </div>
                      <div className="text-left">
                        <span className="block text-white font-bold text-xs md:text-sm">Présentation Immersive</span>
                        <span className="block text-brand-green text-[8px] md:text-[10px] font-bold uppercase tracking-widest">Expérience 3D & Audio</span>
                      </div>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white group-hover:bg-brand-green group-hover:text-brand-dark transition-colors">
                      <Play size={16} fill="currentColor" />
                    </div>
                  </motion.button>

                  {messages.map((msg, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: msg.role === 'user' ? 20 : -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={cn(
                        "flex gap-3 max-w-[85%]",
                        msg.role === 'user' ? "ml-auto flex-row-reverse" : "mr-auto"
                      )}
                    >
                      <div className={cn(
                        "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                        msg.role === 'user' ? "bg-brand-green/20" : "bg-brand-dark"
                      )}>
                        {msg.role === 'user' ? <User size={16} className="text-brand-green" /> : <Bot size={16} className="text-brand-green" />}
                      </div>
                      <div className={cn(
                        "p-3 rounded-2xl text-xs md:text-sm leading-relaxed",
                        msg.role === 'user' 
                          ? "bg-brand-green text-brand-dark font-medium rounded-tr-none" 
                          : "bg-white text-brand-dark shadow-sm border border-black/5 rounded-tl-none"
                      )}>
                        {msg.text}
                      </div>
                    </motion.div>
                  ))}
                  {isLoading && (
                    <div className="flex gap-3 mr-auto max-w-[85%]">
                      <div className="w-8 h-8 rounded-lg bg-brand-dark flex items-center justify-center shrink-0">
                        <Bot size={16} className="text-brand-green" />
                      </div>
                      <div className="bg-white p-3 rounded-2xl rounded-tl-none border border-black/5 shadow-sm">
                        <Loader2 size={18} className="text-brand-green animate-spin" />
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div className="p-4 bg-white border-t border-black/5">
                  <div className="relative">
                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                      placeholder="Posez votre question..."
                      className="w-full bg-brand-light border border-black/5 rounded-2xl py-3 pl-4 pr-12 text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-brand-green/50 transition-all"
                    />
                    <button
                      onClick={handleSend}
                      disabled={!input.trim() || isLoading}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-brand-dark text-brand-green rounded-xl flex items-center justify-center hover:bg-brand-green hover:text-brand-dark transition-all disabled:opacity-50"
                    >
                      <Send size={16} />
                    </button>
                  </div>
                  <p className="text-[8px] md:text-[10px] text-center text-gray-400 mt-3 font-medium uppercase tracking-widest">
                    Propulsé par MADAGASCAR DESIGNER AI
                  </p>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
