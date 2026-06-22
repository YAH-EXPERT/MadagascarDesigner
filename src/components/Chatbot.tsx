import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, Send, X, Minimize2, Maximize2, User, Bot, Loader2, Sparkles, Play, Paperclip, Image as ImageIcon, Phone, Mic, MicOff, Volume2, VolumeX, Eye, Check, CheckCircle2, History } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { getChatResponse } from '../services/gemini';
import { generateSpeech } from '../services/tts';
import { FuturisticAICall } from './FuturisticAICall';
import { usePresentation } from '../App';
import { useSiteConfig } from '../contexts/SiteConfigContext';
import { db, auth } from '../firebase';
import { collection, addDoc, serverTimestamp, doc, setDoc, query, where, getDocs, limit } from 'firebase/firestore';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

import { PlanViewer } from './PlanViewer';

interface Message {
  id: string;
  role: 'user' | 'bot';
  text: string;
  isLanguagePrompt?: boolean;
  isServicePrompt?: boolean;
  image?: string;
  planData?: any;
  isLeadFormPrompt?: boolean;
}

const getServiceSuggestions = (lang: string | null) => {
  if (lang === 'mg') {
    return [
      { id: 'collaboration', label: '🤝 Fiaraha-miasa B2B', path: '/b2b' },
      { id: 'architecture', label: '🏛️ Maritrano sy asa fanorenana', path: '/architecture-cle-en-main' },
      { id: 'pavage', label: '🧱 Pavage Auto-bloquant', path: '/pavage' },
      { id: 'terrains', label: '🏞️ Varotra tany tondro tokana', path: '/immobilier' },
      { id: 'etudes', label: '🏗️ Fandalinana & Fanorenana', path: '/services' },
      { id: 'portfolio', label: '✨ Portfolio sary', path: '/portfolio' }
    ];
  }
  if (lang === 'en') {
    return [
      { id: 'collaboration', label: '🤝 B2B Collaboration', path: '/b2b' },
      { id: 'architecture', label: '🏛️ Architecture & Turnkey', path: '/architecture-cle-en-main' },
      { id: 'pavage', label: '🧱 Interlocking Paving', path: '/pavage' },
      { id: 'terrains', label: '🏞️ Land Sales', path: '/immobilier' },
      { id: 'etudes', label: '🏗️ Studies & Construction', path: '/services' },
      { id: 'portfolio', label: '✨ Portfolio', path: '/portfolio' }
    ];
  }
  return [
    { id: 'collaboration', label: '🤝 Collaboration B2B', path: '/b2b' },
    { id: 'architecture', label: '🏛️ Architecture', path: '/architecture-cle-en-main' },
    { id: 'pavage', label: '🧱 Pavage Auto-Bloquant', path: '/pavage' },
    { id: 'terrains', label: '🏞️ Vente de terrains', path: '/immobilier' },
    { id: 'etudes', label: '🏗️ Études & Construction', path: '/services' },
    { id: 'portfolio', label: '✨ Portfolio', path: '/portfolio' }
  ];
};

const PlanRevealWrapper = ({ planData }: { planData: any }) => {
  const [revealed, setRevealed] = useState(false);
  
  if (!revealed) {
    return (
      <button 
        onClick={() => setRevealed(true)}
        className="mt-4 flex items-center gap-2 bg-brand-dark text-brand-green px-4 py-3 rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-brand-green hover:text-brand-dark transition-colors shadow-lg border border-brand-green border-opacity-30 w-full justify-center"
      >
        <Eye size={18} />
        Consulter le plan architectural généré
      </button>
    );
  }
  
  return (
    <div className="mt-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
      <PlanViewer 
        title={planData.title} 
        facades={planData.facades} 
        technicalSpecs={planData.technicalSpecs} 
      />
    </div>
  );
};

export default function Chatbot() {
  const navigate = useNavigate();
  const { setAppLanguage } = useSiteConfig();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isVoiceMode, setIsVoiceMode] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [input, setInput] = useState('');
  const [language, setLanguage] = useState<string | null>(null);
  const [hasSelectedService, setHasSelectedService] = useState(false);
  const [suggestedQuestions, setSuggestedQuestions] = useState<{id: string, label: string}[]>([]);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [userIdentifier, setUserIdentifier] = useState<string>(() => localStorage.getItem('chatbot_user_identifier') || '');
  const [historySessions, setHistorySessions] = useState<any[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [identifierInput, setIdentifierInput] = useState('');

  const [sessionId, setSessionId] = useState<string>(() => {
    const existing = localStorage.getItem('chatbot_current_session_id');
    if (existing) return existing;
    const fresh = `session_${Date.now()}`;
    localStorage.setItem('chatbot_current_session_id', fresh);
    return fresh;
  });

  const [messages, setMessages] = useState<Message[]>([]);

  // Persistent session syncer
  const persistSession = async (
    currentMsgs: Message[],
    currentLang: string | null = language,
    serviceSel: boolean = hasSelectedService,
    suggQ: any[] = suggestedQuestions
  ) => {
    if (!sessionId) return;
    
    // Save locally
    const sessionObj = {
      id: sessionId,
      user_identifier: userIdentifier,
      messages: currentMsgs,
      language: currentLang,
      hasSelectedService: serviceSel,
      suggestedQuestions: suggQ,
      updatedAt: new Date().toISOString()
    };
    
    localStorage.setItem(`chatbot_session_${sessionId}`, JSON.stringify(sessionObj));
    
    try {
      const localListRaw = localStorage.getItem('chatbot_session_list');
      let localList: string[] = localListRaw ? JSON.parse(localListRaw) : [];
      if (!localList.includes(sessionId)) {
        localList.push(sessionId);
        localStorage.setItem('chatbot_session_list', JSON.stringify(localList));
      }
    } catch (e) {
      console.error("Local storage indexing error:", e);
    }

    // Sync to Firestore if user identifier (phone/email) is set
    if (userIdentifier && userIdentifier.trim() !== '') {
      try {
        await setDoc(doc(db, 'chatbot_sessions', sessionId), {
          id: sessionId,
          user_identifier: userIdentifier.trim().toLowerCase(),
          messages: currentMsgs,
          language: currentLang,
          hasSelectedService: serviceSel,
          suggestedQuestions: suggQ,
          updatedAt: serverTimestamp()
        }, { merge: true });
        console.log("Chat session synchronized to cloud database successfully!");
      } catch (err) {
        console.error("Failed to synchronize session to Firestore:", err);
      }
    }
  };

  // Automatic state watcher for background persistence
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (messages.length > 0) {
      persistSession(messages, language, hasSelectedService, suggestedQuestions);
    }
  }, [messages, language, hasSelectedService, suggestedQuestions]);

  // Handle identifier update and immediate backup
  useEffect(() => {
    if (userIdentifier) {
      localStorage.setItem('chatbot_user_identifier', userIdentifier);
      if (messages.length > 0) {
        persistSession(messages, language, hasSelectedService, suggestedQuestions);
      }
    } else {
      localStorage.removeItem('chatbot_user_identifier');
    }
  }, [userIdentifier]);

  // Synchronize with external active user account (Firebase auth)
  useEffect(() => {
    import('../firebase').then(({ auth, onAuthStateChanged }) => {
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        if (user) {
          const identifier = user.email || user.phoneNumber || '';
          if (identifier && !localStorage.getItem('chatbot_user_identifier')) {
            setUserIdentifier(identifier);
          }
        }
      });
      return unsubscribe;
    }).catch((e) => console.log("Auth listener setup exception:", e));
  }, []);

  // Restore session state on load or sessionId change
  useEffect(() => {
    const savedSessionRaw = localStorage.getItem(`chatbot_session_${sessionId}`);
    if (savedSessionRaw) {
      try {
        const s = JSON.parse(savedSessionRaw);
        if (s.messages && s.messages.length > 0) {
          setMessages(s.messages);
          setLanguage(s.language || null);
          if (s.language) setAppLanguage(s.language);
          setHasSelectedService(s.hasSelectedService || false);
          if (s.suggestedQuestions) {
            setSuggestedQuestions(s.suggestedQuestions);
          }
          return;
        }
      } catch (e) {
        console.error("Failed to restore initial chat session:", e);
      }
    }
    
    // Default welcome fallback
    setMessages([
      { 
        id: 'init',
        role: 'bot', 
        text: "Bonjour ! Quelle langue choisissez-vous ?\nHello! Which language do you choose?\nSalama! Fiteny inona no isafidiananao?",
        isLanguagePrompt: true
      }
    ]);
    setLanguage(null);
    setHasSelectedService(false);
    setSuggestedQuestions([]);
  }, [sessionId]);

  // Fetch past anonymous local discussions
  const fetchAnonymousHistory = () => {
    try {
      const localListRaw = localStorage.getItem('chatbot_session_list');
      const localIds: string[] = localListRaw ? JSON.parse(localListRaw) : [];
      const list: any[] = [];
      localIds.forEach(id => {
        const raw = localStorage.getItem(`chatbot_session_${id}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (!parsed.user_identifier || parsed.user_identifier.trim() === '') {
            list.push(parsed);
          }
        }
      });
      list.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
      setHistorySessions(list);
    } catch (e) {
      console.error("Error fetching anonymous history", e);
    }
  };

  // Fetch past authenticated / logged index discussions from Cloud Firestore & local storage
  const fetchUserHistory = async (identifier: string) => {
    if (!identifier || identifier.trim() === '') return;
    const cleanId = identifier.trim().toLowerCase();
    setIsLoadingHistory(true);
    try {
      const qSession = query(
        collection(db, 'chatbot_sessions'),
        where('user_identifier', '==', cleanId)
      );
      const snapshot = await getDocs(qSession);
      const dbSessions: any[] = [];
      snapshot.forEach(docSnap => {
        const data = docSnap.data();
        let updatedTime = data.updatedAt;
        if (updatedTime?.toDate) {
          updatedTime = updatedTime.toDate().toISOString();
        } else if (updatedTime && typeof updatedTime === 'object' && updatedTime.seconds) {
          updatedTime = new Date(updatedTime.seconds * 1000).toISOString();
        } else {
          updatedTime = data.updatedAt || new Date().toISOString();
        }
        dbSessions.push({
          ...data,
          updatedAt: updatedTime
        });
      });

      const localListRaw = localStorage.getItem('chatbot_session_list');
      const localIds: string[] = localListRaw ? JSON.parse(localListRaw) : [];
      const mergedSessionsMap = new Map<string, any>();

      dbSessions.forEach(s => {
        mergedSessionsMap.set(s.id, s);
      });

      localIds.forEach(id => {
        try {
          const raw = localStorage.getItem(`chatbot_session_${id}`);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed.user_identifier?.trim().toLowerCase() === cleanId) {
              if (!mergedSessionsMap.has(id) || new Date(parsed.updatedAt) > new Date(mergedSessionsMap.get(id).updatedAt)) {
                mergedSessionsMap.set(id, parsed);
              }
            }
          }
        } catch (e) {
          console.error("Failed to parse local session:", e);
        }
      });

      const sorted = Array.from(mergedSessionsMap.values()).sort((a, b) => {
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });

      setHistorySessions(sorted);
    } catch (err) {
      console.error("Error loading chat history:", err);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  // Auto reload when history is toggled or userIdentifier changes
  useEffect(() => {
    if (isHistoryOpen) {
      if (userIdentifier) {
        fetchUserHistory(userIdentifier);
      } else {
        fetchAnonymousHistory();
      }
    }
  }, [isHistoryOpen, userIdentifier]);

  // Start new clean session Study
  const startNewSession = () => {
    const freshId = `session_${Date.now()}`;
    setSessionId(freshId);
    localStorage.setItem('chatbot_current_session_id', freshId);
    
    const welcomeMsg: Message = { 
      id: 'init',
      role: 'bot', 
      text: "Bonjour ! Quelle langue choisissez-vous ?\nHello! Which language do you choose?\nSalama! Fiteny inona no isafidiananao?",
      isLanguagePrompt: true
    };
    
    setMessages([welcomeMsg]);
    setLanguage(null);
    setHasSelectedService(false);
    setSuggestedQuestions([]);
    setIsHistoryOpen(false);
    
    setTimeout(() => {
      persistSession([welcomeMsg], null, false, []);
    }, 100);
  };
  const [isLoading, setIsLoading] = useState(false);
  const [currentlyPlayingIndex, setCurrentlyPlayingIndex] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const { isPresentationActive, setIsPresentationActive } = usePresentation();

  const [leadFormState, setLeadFormState] = useState({
    name: '',
    phone: '',
    location: '',
    optionalMessage: '',
    precalculatedDemand: '',
    isSubmitted: false,
    isSending: false
  });

  const triggerLeadForm = () => {
    // Determine current page and precalculate demand
    const currentPath = window.location.pathname;
    let demand = "";
    if (currentPath.includes('pavage')) {
      demand = language === 'mg' 
        ? "Tetikasa fametrahana rarivato (Pavage)" 
        : "Projet de pose de pavage auto-bloquant";
    } else if (currentPath.includes('architecture')) {
      demand = language === 'mg'
        ? "Tetikasa maritrano sy fanorenana trano"
        : "Projet d'architecture et construction de maison clef en main";
    } else if (currentPath.includes('immobilier') || currentPath.includes('terrains')) {
      demand = language === 'mg'
        ? "Tetikasa fividianana na fitadiavana tany"
        : "Projet d'achat ou de recherche de terrain";
    } else if (currentPath.includes('b2b')) {
      demand = language === 'mg'
        ? "Fiaraha-miasa ara-barotra B2B"
        : "Projet de collaboration professionnelle B2B";
    } else {
      demand = language === 'mg'
        ? "Fangatahana fanadihadiana ankapobeny"
        : "Demande d'information générale de projet";
    }

    setLeadFormState({
      name: '',
      phone: '',
      location: '',
      optionalMessage: '',
      precalculatedDemand: demand,
      isSubmitted: false,
      isSending: false
    });

    const promptText = language === 'mg'
      ? "Fenoy ireto manaraka ireto azafady, tompoko, mba ahafahan'i YAH miverina aminao haingana dia haingana."
      : "Veuillez renseigner vos coordonnées ci-dessous pour que YAH (Madagascar Designer) puisse prendre contact avec vous rapidement.";

    setMessages(prev => [
      ...prev,
      {
        id: `lead_${Date.now()}`,
        role: 'bot',
        text: promptText,
        isLeadFormPrompt: true
      }
    ]);
  };

  const submitLeadForm = async () => {
    if (!leadFormState.name.trim() || !leadFormState.phone.trim() || !leadFormState.location.trim()) {
      return;
    }

    setLeadFormState(prev => ({ ...prev, isSending: true }));

    try {
      // 1. Save to Firestore under `/leads/`
      try {
        await addDoc(collection(db, 'leads'), {
          name: leadFormState.name,
          phone: leadFormState.phone,
          location: leadFormState.location,
          message: leadFormState.optionalMessage,
          precalculatedDemand: leadFormState.precalculatedDemand,
          createdAt: serverTimestamp()
        });
        console.log("Lead saved successfully in Firestore 'leads' collection!");
      } catch (fsError) {
        console.error("Firestore save exception:", fsError);
      }

      // 2. Call backend route to send automatic Email and WhatsApp notifications to YAH
      try {
        await fetch('/api/send-lead-data', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            name: leadFormState.name,
            phone: leadFormState.phone,
            location: leadFormState.location,
            optionalMessage: leadFormState.optionalMessage,
            precalculatedDemand: leadFormState.precalculatedDemand
          })
        });
        console.log("Notified YAH via Email & WhatsApp successfully!");
      } catch (notifyError) {
        console.error("Notification trigger exception:", notifyError);
      }

      // 3. Update State
      setLeadFormState(prev => ({ ...prev, isSending: false, isSubmitted: true }));

      // Speak thank you voice instantly
      const thankYouText = language === 'mg'
        ? "Mankasitraka tompoko! Misaotra taminao nanolotra ny mombamomba anao. Hifandray aminao haingana dia haingana izahay."
        : "Merci ! Vos coordonnées ont bien été transmises. Nous revenons vers vous dans les plus brefs délais... à bientôt !";

      speakText(thankYouText, messages.length + 1, 0);

      // Add success response bubble to chat
      setMessages(prev => [
        ...prev,
        {
          id: `thankyou_${Date.now()}`,
          role: 'bot',
          text: thankYouText
        }
      ]);

    } catch (error) {
      console.error("Failed to submit lead:", error);
      setLeadFormState(prev => ({ ...prev, isSending: false }));
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, selectedImage, isOpen, isMinimized]);

  if (isPresentationActive) return null;

  const handleLanguageSelect = (lang: string) => {
    setLanguage(lang);
    setAppLanguage(lang); // Sync language to pages globally!
    let welcomeMessage = "";
    if (lang === 'fr') welcomeMessage = "Bienvenue... je suis l'assistante professionnelle de Madagascar Designer qui va vous guider jusqu'à la réalisation esquisse de votre projet... que puis-je faire pour vous ?";
    else if (lang === 'en') welcomeMessage = "Welcome... I am the professional assistant of Madagascar Designer who will guide you to the conceptualization of your project... what can I do for you?";
    else if (lang === 'mg') welcomeMessage = "Mankasitraka tompoko! Tongasoa eto amin'ny Madagascar Designer. Izaho no mpanampy anao hitarika sy hanoro hevitra anao hahazoana ny sary endriky ny tetikasanao. Inona moa no azoko ampiana anao, azafady tompoko?";
    
    const newMessages: Message[] = [{ id: 'welcome', role: 'bot', text: welcomeMessage, isServicePrompt: true }];
    setMessages(newMessages);
    // Automatically speak the welcome message instantly (0 delay)
    speakText(welcomeMessage, 0, 0);
  };


  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const speakText = async (text: string, index: number, delayPlayMs: number = 0) => {
    // If already playing this message, stop it
    if (currentlyPlayingIndex === index) {
      stopAudio();
      return;
    }

    // Stop any current audio
    stopAudio();
    
    try {
      setCurrentlyPlayingIndex(index);
      setIsSpeaking(true);
      
      const startTime = Date.now();
      // Try high-quality Gemini TTS first (if online)
      let audioUrl = "browser-tts-fallback";
      if (navigator.onLine) {
        try {
          audioUrl = await generateSpeech(text, 'Kore');
        } catch (e) {
          console.warn("Gemini TTS failed, using browser fallback");
        }
      }
      
      // Calculate remaining delay to ensure exact pause before reading
      const elapsed = Date.now() - startTime;
      const remainingDelay = Math.max(0, delayPlayMs - elapsed);
      if (remainingDelay > 0) {
        await new Promise(resolve => setTimeout(resolve, remainingDelay));
      }

      if (audioUrl === "browser-tts-fallback") {
        const utterance = new SpeechSynthesisUtterance(text);
        
        // Find the most "natural" and "sublime" voice available
        const voices = window.speechSynthesis.getVoices();
        
        // Priority for French: Premium/High-quality feminine voices
        const preferredVoices = [
          'Hortense',
          'Audrey',
          'Amélie',
          'Google français',
          'Aurelie',
          'Margot',
          'Denise',
          'Thomas' // Fallback
        ];

        let selectedVoice = null;
        
        if (language === 'en') {
          const enVoices = voices.filter(v => v.lang.startsWith('en'));
          selectedVoice = enVoices.find(v => v.name.includes('Premium') || v.name.includes('Natural') || v.name.includes('Female')) || enVoices[0];
          utterance.lang = 'en-US';
        } else {
          // Default to French for FR and MG (as MG voices are rare)
          const frVoices = voices.filter(v => v.lang.startsWith('fr'));
          selectedVoice = frVoices.find(v => preferredVoices.some(p => v.name.includes(p))) || 
                          frVoices.find(v => v.name.includes('Premium') || v.name.includes('Natural') || v.name.includes('Female')) || 
                          frVoices[0];
          utterance.lang = 'fr-FR';
        }

        if (selectedVoice) {
          utterance.voice = selectedVoice;
        }

        // Natural, warm, slightly slower speech parameters for an attractive, welcoming assistant vibe
        utterance.rate = 1.0; 
        utterance.pitch = 1.05; 
        utterance.volume = 1.0;

        utterance.onend = () => {
          setIsSpeaking(false);
          setCurrentlyPlayingIndex(null);
        };
        
        utterance.onerror = () => {
          setIsSpeaking(false);
          setCurrentlyPlayingIndex(null);
        };

        window.speechSynthesis.speak(utterance);
      } else {
        if (audioRef.current) {
          audioRef.current.src = audioUrl;
          audioRef.current.play();
          audioRef.current.onended = () => {
            setIsSpeaking(false);
            setCurrentlyPlayingIndex(null);
          };
        }
      }
    } catch (error) {
      console.error("Speech error:", error);
      setIsSpeaking(false);
      setCurrentlyPlayingIndex(null);
    }
  };

  const stopAudio = () => {
    window.speechSynthesis.cancel();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsSpeaking(false);
    setCurrentlyPlayingIndex(null);
  };

  const handleServiceClick = async (service: { id: string, label: string, path?: string }) => {
    // Unlock audio context
    if (window.speechSynthesis) {
        const silentUtterance = new SpeechSynthesisUtterance('');
        silentUtterance.volume = 0;
        window.speechSynthesis.speak(silentUtterance);
    }
    if (audioRef.current) {
        audioRef.current.play().then(() => {
          audioRef.current?.pause();
        }).catch(() => {});
    }

    const userMessage = language === 'mg' 
      ? `Te hahafantatra bebe kokoa momba ny: ${service.label} aho, azafady tompoko`
      : `Je souhaite en savoir plus sur : ${service.label}`;
    const newMessages = [...messages, { id: Date.now().toString(), role: 'user' as const, text: userMessage }];
    setMessages(newMessages);
    setIsLoading(true);
    setHasSelectedService(true);

    if (language === 'mg') {
      if (service.id === 'pavage') {
        setSuggestedQuestions([
          { id: 'q1', label: "Inona avy ny modely misy, azafady tompoko ?" },
          { id: 'q2', label: "Ohatrinona ny vidin'ny fametrahana azy, azafady tompoko ?" },
          { id: 'q3', label: "Misy mahazaka fiara mavesatra ve, azafady tompoko ?" },
        ]);
      } else {
        setSuggestedQuestions([
          { id: 'q1', label: "Afaka hazavainao ve ity tolotra ity, azafady tompoko ?" },
          { id: 'q2', label: "Ohatrinona ny tetibola eritreretina, azafady tompoko ?" },
          { id: 'q3', label: "Ahoana ny fomba handraisana fotoana, azafady tompoko ?" },
        ]);
      }
    } else if (language === 'en') {
      if (service.id === 'pavage') {
        setSuggestedQuestions([
          { id: 'q1', label: 'What are the available models?' },
          { id: 'q2', label: 'What are the installation rates?' },
          { id: 'q3', label: 'Do you offer heavy-duty paving blocks?' },
        ]);
      } else {
        setSuggestedQuestions([
          { id: 'q1', label: 'Can you detail this service?' },
          { id: 'q2', label: 'What is the average budget?' },
          { id: 'q3', label: 'How to make an appointment?' },
        ]);
      }
    } else {
      if (service.id === 'pavage') {
        setSuggestedQuestions([
          { id: 'q1', label: 'Quels sont les différents modèles ?' },
          { id: 'q2', label: 'Quels sont les tarifs de pose ?' },
          { id: 'q3', label: 'Proposez-vous des pavés pour charges lourdes ?' },
        ]);
      } else {
        setSuggestedQuestions([
          { id: 'q1', label: 'Pouvez-vous détailler ce service ?' },
          { id: 'q2', label: 'Quel est le budget moyen ?' },
          { id: 'q3', label: 'Comment prendre rendez-vous ?' },
        ]);
      }
    }

    if (service.path) {
      if (window.location.pathname !== service.path) {
        navigate(service.path);
        // Small delay to allow the page to render
        await new Promise(resolve => setTimeout(resolve, 300));
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Custom instant response for specific services to follow the prompt specifically
    if (service.id === 'pavage') {
      const botResponse = language === 'mg'
        ? "Mankasitraka tompoko! Inty avy ny tantaran'ireo Rarivato (Pavage) manampy bika ny tokotany izay atolotray anao amin'ny fomba miavaka. Araka ny hitanao eto amin'ity takelaka ity dia manana karazany mihoatra ny 20 izay tena mateza sy avo lenta izahay, na ho an'ny fandehanana an-tongotra izany na ho an'ny fiara mavesatra tompoko. Inona avy ny antsipiriany na modely tianao ho fantatra momba izany, azafady tompoko?"
        : "Voici notre collection de pavage auto-bloquant. Comme vous pouvez le voir sur cette page, nous proposons plus de 20 modèles de haute qualité pour tous les trafics, du piéton au poids lourd. Les coloris et finitions sont variés et d'une résistance exceptionnelle. Quel style ou quelle utilisation recherchez-vous pour votre extérieur ?";
      
      setIsLoading(false);
      const botIndex = newMessages.length;
      const finalMessages = [...newMessages, { id: Date.now().toString(), role: 'bot' as const, text: botResponse }];
      setMessages(finalMessages);
      speakText(botResponse, botIndex, 0); // Read immediately
      return;
    }

    // Default to Gemini for others
    try {
      import('../services/turbo-engine').then(({ turboEngine }) => {
        turboEngine.trackInteraction(`chat_service_selected_${service.id}`);
      }).catch(() => {});
      
      const history = newMessages.filter(m => !m.isLanguagePrompt).map(m => ({
        role: m.role === 'user' ? 'user' as 'user' : 'model' as 'model',
        text: m.text,
        image: m.image
      }));
      
      const prompt = language === 'mg'
        ? `L'utilisateur s'intéresse au service: ${service.label}. Présente brièvement ce service de façon claire et concise en t'appuyant sur la page où il se trouve. Termine par 1 ou 2 questions simples au choix. Consignes de style : Rédige ta réponse en malgache. Utilise un ton courtois, simple et respectueux (avec des termes comme "tompoko", "azafady" de manière naturelle et fluide). Ne sois pas exagérément théâtral, emphatique ou lourd (évite de surcharger de rituels pompeux ou d'expressions surannées de type "tomba mihaja"). Parle de YAH (Yves Andrianantenaina Herilanto), créateur de Madagascar Designer, de façon sobre et respectueuse.`
        : `L'utilisateur s'intéresse au service: ${service.label}. Présente brièvement ce service avec des exemples de qualité comme demandé, en t'appuyant sur la page où il se trouve. Termine par 1 ou 2 questions simples au choix.`;
      
      const botResponse = await getChatResponse(prompt, history, language || 'fr');
      
      setIsLoading(false);
      
      let finalResponseText = botResponse;
      let planData = undefined;
      
      const jsonStart = botResponse.indexOf('```json');
      if (jsonStart !== -1) {
        const jsonEnd = botResponse.lastIndexOf('```');
        if (jsonEnd > jsonStart) {
          try {
            const jsonStr = botResponse.substring(jsonStart + 7, jsonEnd).trim();
            planData = JSON.parse(jsonStr);
            finalResponseText = botResponse.substring(0, jsonStart).trim();
          } catch (e) {
            console.error("Failed to parse plan JSON", e);
          }
        }
      }

      const botIndex = newMessages.length;
      setMessages(prev => [...prev, { id: Date.now().toString(), role: 'bot' as const, text: finalResponseText, planData }]);
      // Read immediately
      speakText(finalResponseText, botIndex, 0);
      
    } catch (error) {
      console.error('Chat error:', error);
      const errorMsg = language === 'mg'
        ? "Miala tsiny tompoko, misy olana ara-teknika kely ny fifandraisana. Eto ihany aho raha vao miverina ny tambajotra, azafady tompoko."
        : "Désolé, je rencontre une difficulté technique. Je suis là dès que le réseau sera rétabli.";
      const botIndex = newMessages.length;
      setMessages(prev => [...prev, { id: Date.now().toString(), role: 'bot', text: errorMsg }]);
      speakText(errorMsg, botIndex, 0);
      setIsLoading(false);
    }
  };

  const handleSend = async (customText?: string) => {
    const textToUse = customText || input.trim();
    if ((!textToUse && !selectedImage) || isLoading || !language) return;

    // Unlock audio context for iOS/Safari before awaiting async calls!
    if (window.speechSynthesis) {
        const silentUtterance = new SpeechSynthesisUtterance('');
        silentUtterance.volume = 0;
        window.speechSynthesis.speak(silentUtterance);
    }
    if (audioRef.current) {
        audioRef.current.play().then(() => {
          audioRef.current?.pause();
        }).catch(() => {});
    }

    // Call turbo engine for analytics tracking seamlessly
    import('../services/turbo-engine').then(({ turboEngine }) => {
      turboEngine.trackInteraction('chat_message_sent');
    }).catch(() => {});

    const userMessage = textToUse;
    const imageToSend = selectedImage;
    
    setInput('');
    setSelectedImage(null);
    
    const newMessages = [...messages, { id: Date.now().toString(), role: 'user' as const, text: userMessage, image: imageToSend || undefined }];
    setMessages(newMessages);
    setIsLoading(true);

    try {
      const history = messages.filter(m => !m.isLanguagePrompt).map(m => ({
        role: m.role === 'user' ? 'user' : 'model',
        text: m.text,
        image: m.image
      }));
      
      // Try sending to WhatsApp (fail silently if offline)
      if (navigator.onLine) {
        fetch('/api/send-chat-whatsapp', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ message: userMessage, history }),
        }).catch(err => console.error("Failed to send to WhatsApp:", err));
      }

      // Delegate pure offline logic entirely to Gemini proxy handler which is Turbo Engine accelerated
      const customPrompt = language === 'mg' 
        ? `${userMessage} (Consignes de style : Rédige ta réponse en malgache. Utilise un ton courtois, simple, professionnel et respectueux de manière naturelle avec "tompoko" ou "azafady". Évite absolument d'utiliser des artifices théâtraux, emphatiques ou d'en faire trop d'une manière artificielle ou lourde du style "tomba mihaja".)`
        : userMessage;
      const botResponse = await getChatResponse(customPrompt, history, language, imageToSend || undefined);
      
      let cleanText = botResponse || "";
      let planData = null;
      
      const planMatch = cleanText.match(/```arch-plan\n([\s\S]*?)\n```/);
      if (planMatch) {
          try {
              planData = JSON.parse(planMatch[1]);
              cleanText = cleanText.replace(planMatch[0], "").trim();
          } catch (e) {
              console.error("Failed to parse plan data:", e);
          }
      }

      const botMsg: Message = { 
        id: Date.now().toString(), 
        role: 'bot', 
        text: cleanText || (planData ? "Voici le plan architectural optimisé par Deep Learning :" : "Désolé, je n'ai pas pu générer de réponse."),
        planData
      };
      setMessages(prev => [...prev, botMsg]);
      
      if (cleanText) {
        // Automatically speak every generation instantly (0 delay)
        speakText(cleanText, messages.length + 1, 0);
      }
    } catch (error) {
      console.error('Chatbot error:', error);
      setMessages(prev => [...prev, { id: Date.now().toString(), role: 'bot', text: "Une petite erreur est survenue, mais je suis toujours là ! N'hésitez pas à nous appeler directement au +261 34 04 999 99." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleVoiceMode = () => {
    setIsVoiceMode(!isVoiceMode);
    if (isSpeaking) {
      stopAudio();
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[60] flex flex-col gap-4 items-end">
      <audio ref={audioRef} className="hidden" />
      <AnimatePresence>
        {!isOpen && (
          <div className="flex flex-col gap-4 items-end">
            <motion.button
              initial={{ scale: 0, x: 20 }}
              animate={{ scale: 1, x: 0 }}
              exit={{ scale: 0, x: 20 }}
              onClick={() => {
                setIsOpen(true);
                setIsVoiceMode(true);
              }}
              className="w-14 h-14 bg-white text-brand-dark rounded-full shadow-2xl flex items-center justify-center hover:scale-110 transition-transform group border-2 border-brand-green"
              title="Appel Vocal Direct"
            >
              <Phone size={24} className="text-brand-green group-hover:scale-110 transition-transform" />
              <span className="absolute right-full mr-4 bg-brand-dark text-white px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity shadow-xl">
                Appel Vocal
              </span>
            </motion.button>

            <motion.button
              initial={{ scale: 0, rotate: -45 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0, rotate: 45 }}
              onClick={() => setIsOpen(true)}
              className="w-16 h-16 bg-brand-green text-brand-dark rounded-full shadow-2xl flex items-center justify-center hover:scale-110 transition-transform group relative"
            >
              <MessageSquare size={28} className="group-hover:rotate-12 transition-transform" />
              <span className="absolute right-full mr-4 bg-brand-dark text-white px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity shadow-xl">
                Chatter avec nous
              </span>
            </motion.button>
          </div>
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
              height: isMinimized ? 'auto' : 'min(600px, 85vh)'
            }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            className="w-[300px] sm:w-[350px] md:w-[450px] bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col border border-black/5"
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
                  onClick={() => {
                    setIsHistoryOpen(!isHistoryOpen);
                    setIsVoiceMode(false); // Stop voice mode when browsing history
                  }}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all font-bold text-[10px] uppercase tracking-wider",
                    isHistoryOpen ? "bg-brand-green text-brand-dark" : "bg-white/10 text-white hover:bg-white/20"
                  )}
                  title={language === 'mg' ? "Tantara ara-tantara" : "Historique des discussions"}
                >
                  <History size={14} />
                  <span>{language === 'mg' ? "Tantara" : "Historique"}</span>
                </button>
                <button 
                  onClick={toggleVoiceMode}
                  className={cn(
                    "flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all font-bold text-[10px] uppercase tracking-wider",
                    isVoiceMode ? "bg-brand-green text-brand-dark" : "bg-white/10 text-white hover:bg-white/20"
                  )}
                  title={isVoiceMode ? "Désactiver l'appel vocal" : "Démarrer un appel vocal"}
                >
                  <Phone size={14} fill={isVoiceMode ? "currentColor" : "none"} />
                  <span>{isVoiceMode ? "En Appel" : "Appeler"}</span>
                </button>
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

            {/* Chat/Voice Area */}
            {!isMinimized && (
              <>
                {isHistoryOpen ? (
                  <div className="flex-grow flex flex-col p-6 bg-brand-light/45 overflow-y-auto space-y-4 min-h-[400px]">
                    <div className="flex items-center justify-between pb-2 border-b border-black/5">
                      <h4 className="font-bold text-xs md:text-sm text-brand-dark uppercase tracking-wider flex items-center gap-2">
                        <History size={16} className="text-brand-green" />
                        <span>{language === 'mg' ? "Tantara ny Dinika" : "Historique des études"}</span>
                      </h4>
                      <button
                        onClick={startNewSession}
                        className="bg-brand-dark text-brand-green hover:bg-brand-green hover:text-brand-dark text-[10px] font-bold uppercase tracking-wider py-1.5 px-3 rounded-lg transition-all shadow-md active:scale-95 flex items-center gap-1"
                      >
                        <span>+</span>
                        <span>{language === 'mg' ? "Hianatra Vaovao" : "Nouvelle Étude"}</span>
                      </button>
                    </div>

                    {/* Authentication / Sync Identifier Box */}
                    <div className="p-4 rounded-xl bg-gradient-to-r from-brand-dark to-brand-dark/95 text-white space-y-3 shadow-md border border-brand-green/20">
                      {userIdentifier ? (
                        <div className="space-y-2">
                          <p className="text-[10px] text-brand-green font-bold uppercase tracking-wider">
                            {language === 'mg' ? "Mpanjifa mifandray :" : "Client identifié :"}
                          </p>
                          <div className="flex items-center justify-between gap-2 bg-white/5 rounded-lg px-2 py-1.5 border border-white/10">
                            <span className="text-xs font-mono font-medium overflow-hidden text-ellipsis whitespace-nowrap max-w-[200px]">
                              {userIdentifier}
                            </span>
                            <button
                              onClick={() => {
                                setUserIdentifier('');
                              }}
                              className="text-[9px] hover:text-red-400 font-bold uppercase underline shrink-0"
                            >
                              {language === 'mg' ? "Hiala" : "Déconnecter"}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          <div>
                            <p className="text-[11px] font-bold text-white/90">
                              {language === 'mg' 
                                ? "Mifandraisa hampifandray ny fandalinanao :" 
                                : "Retrouvez vos discussions passées :"}
                            </p>
                            <p className="text-[9px] text-gray-400 mt-0.5 leading-snug">
                              {language === 'mg'
                                ? "Adiro ny laharana finday na e-mail hahitana ny sary sy tetikasanao."
                                : "Entrez votre numéro de téléphone ou e-mail pour synchroniser vos études."}
                            </p>
                          </div>
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const clean = identifierInput.trim();
                              if (clean) {
                                setUserIdentifier(clean);
                                setIdentifierInput('');
                              }
                            }}
                            className="flex items-center gap-1.5"
                          >
                            <input
                              type="text"
                              required
                              value={identifierInput}
                              onChange={(e) => setIdentifierInput(e.target.value)}
                              placeholder={language === 'mg' ? "Finday na Mail..." : "Ex: +261 34 00 000 00 / Email..."}
                              className="flex-grow bg-white text-brand-dark border border-gray-100 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-brand-green/50 focus:outline-none"
                            />
                            <button
                              type="submit"
                              className="bg-brand-green text-brand-dark font-black text-[10px] py-1.5 px-3 rounded-lg hover:bg-white transition-all uppercase tracking-wider"
                            >
                              {language === 'mg' ? "Ok" : "Valider"}
                            </button>
                          </form>
                        </div>
                      )}
                    </div>

                    {/* Discussions List */}
                    <div className="flex-grow space-y-2">
                      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest pl-1">
                        {language === 'mg' ? "Diniho teo aloha" : "Sessions d'étude trouvées"}
                      </p>

                      {isLoadingHistory ? (
                        <div className="py-8 text-center bg-white rounded-xl border border-black/5 flex flex-col items-center gap-2">
                          <Loader2 size={20} className="text-brand-green animate-spin" />
                          <span className="text-[11px] text-gray-400">{language === 'mg' ? "Mikaroka tanteraka..." : "Chargement de vos discussions..."}</span>
                        </div>
                      ) : historySessions.length === 0 ? (
                        <div className="py-8 text-center bg-white rounded-xl border border-black/5 px-4 space-y-2">
                          <p className="text-xs text-brand-dark font-bold">
                            {language === 'mg' ? "Tsy nisy tantara hita tompoko" : "Aucun historique disponible"}
                          </p>
                          <p className="text-[10px] text-gray-400 leading-normal">
                            {language === 'mg'
                              ? "Mbola tsy nanomboka dinika ianao. Tsindrio ny bokotra dinika vaovao eo ambony hanombohana."
                              : "Vous n'avez pas d'historique de discussion enregistré pour le moment."}
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2.5 max-h-[250px] overflow-y-auto pr-1 no-scrollbar">
                          {historySessions.map((session) => {
                            const lastMsg = session.messages && session.messages.length > 0 
                              ? session.messages[session.messages.length - 1]
                              : null;
                            const textPreview = lastMsg ? lastMsg.text : (language === 'mg' ? "Dinika tsy misy hafatra" : "Discussion vide");
                            
                            // Check if this session is the active one!
                            const isActive = session.id === sessionId;

                            return (
                              <div
                                key={session.id}
                                className={cn(
                                  "p-3 rounded-xl border transition-all text-left flex flex-col gap-2 relative group",
                                  isActive 
                                    ? "bg-brand-green/10 border-brand-green/40 shadow-sm" 
                                    : "bg-white border-black/5 hover:border-brand-green/30"
                                )}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-[9px] font-mono text-gray-400 flex items-center gap-1">
                                    <span>📅</span>
                                    <span>
                                      {session.updatedAt ? new Date(session.updatedAt).toLocaleDateString(undefined, {
                                        day: '2-digit', month: '2-digit', year: 'numeric',
                                        hour: '2-digit', minute: '2-digit'
                                      }) : 'Récent'}
                                    </span>
                                  </span>
                                  {isActive && (
                                    <span className="bg-brand-green text-brand-dark text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-full scale-95">
                                      {language === 'mg' ? "Mandeha" : "En cours"}
                                    </span>
                                  )}
                                </div>

                                <p className="text-xs text-brand-dark/95 font-medium line-clamp-2 pr-4">
                                  "{textPreview}"
                                </p>

                                <div className="flex items-center gap-1.5 pt-1 mt-1 border-t border-dashed border-gray-100">
                                  <button
                                    onClick={() => {
                                      // Load this session!
                                      setSessionId(session.id);
                                      localStorage.setItem('chatbot_current_session_id', session.id);
                                      setMessages(session.messages || []);
                                      setLanguage(session.language || null);
                                      if (session.language) setAppLanguage(session.language);
                                      setHasSelectedService(session.hasSelectedService || false);
                                      if (session.suggestedQuestions) {
                                        setSuggestedQuestions(session.suggestedQuestions);
                                      } else {
                                        setSuggestedQuestions([]);
                                      }
                                      setIsHistoryOpen(false);
                                    }}
                                    className={cn(
                                      "flex-grow font-bold text-[10px] py-1.5 px-3.5 rounded-lg active:scale-95 transition-transform flex items-center justify-center gap-1 uppercase tracking-wider",
                                      isActive
                                        ? "bg-brand-dark text-brand-green hover:bg-brand-green hover:text-brand-dark"
                                        : "bg-brand-green text-brand-dark hover:bg-brand-dark hover:text-brand-green"
                                    )}
                                  >
                                    <span>📥</span>
                                    <span>
                                      {language === 'mg' 
                                        ? (isActive ? "Tohizana hatrany" : "Sokafana indray") 
                                        : (isActive ? "Continuer la discussion" : "Restaurer cette discussion")}
                                    </span>
                                  </button>
                                  
                                  {/* Delete Chat Session option */}
                                  <button
                                    onClick={() => {
                                      // Remove locally and trigger list update
                                      localStorage.removeItem(`chatbot_session_${session.id}`);
                                      try {
                                        const listRaw = localStorage.getItem('chatbot_session_list');
                                        if (listRaw) {
                                          let list: string[] = JSON.parse(listRaw);
                                          list = list.filter(id => id !== session.id);
                                          localStorage.setItem('chatbot_session_list', JSON.stringify(list));
                                        }
                                      } catch (e) {}

                                      // Re-trigger reload
                                      if (userIdentifier) {
                                        fetchUserHistory(userIdentifier);
                                      } else {
                                        fetchAnonymousHistory();
                                      }
                                    }}
                                    className="p-1 px-2 text-[10px] text-red-500 hover:bg-red-50 rounded-lg font-bold uppercase transition-colors"
                                    title="Supprimer la session"
                                  >
                                    🗑️
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => setIsHistoryOpen(false)}
                      className="w-full bg-brand-dark text-white text-[10px] font-bold uppercase tracking-widest py-2.5 rounded-xl hover:bg-brand-green hover:text-brand-dark transition-all"
                    >
                      {language === 'mg' ? "Hiverina amin'ny dinika" : "Retour au chat actif"}
                    </button>
                  </div>
                ) : isVoiceMode ? (
                  <div className="flex-grow relative min-h-[400px]">
                    <FuturisticAICall
                      isSpeaking={isSpeaking}
                      isListening={!isSpeaking && !isLoading}
                      onEndCall={() => {
                        setIsVoiceMode(false);
                        stopAudio();
                      }}
                      botName="Assistante YAH"
                      language={language}
                      onSendMessage={(text) => handleSend(text)}
                      onSelectLanguage={(lang) => handleLanguageSelect(lang as any)}
                      onStopAudio={stopAudio}
                    />
                  </div>
                ) : (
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

                  {messages.map((msg) => (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, ease: 'easeOut' }}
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
                        "p-3 rounded-2xl text-xs md:text-sm leading-relaxed whitespace-pre-wrap relative group/msg",
                        msg.role === 'user' 
                          ? "bg-brand-green text-brand-dark font-medium rounded-tr-none" 
                          : "bg-white text-brand-dark shadow-sm border border-black/5 rounded-tl-none"
                      )}>
                        {msg.image && (
                          <img src={msg.image || undefined} alt="Uploaded" className="max-w-full rounded-lg mb-2" />
                        )}
                        {msg.text}
                        
                        {msg.planData && (
                          <PlanRevealWrapper 
                            planData={msg.planData}
                          />
                        )}
                        
                        {msg.role === 'bot' && !msg.isLanguagePrompt && (
                          <div className="flex items-center gap-2 mt-2 opacity-0 group-hover/msg:opacity-100 transition-opacity">
                            <button 
                              onClick={() => {
                                if (currentlyPlayingIndex === messages.findIndex(m => m.id === msg.id)) {
                                  audioRef.current?.pause();
                                  setCurrentlyPlayingIndex(null);
                                } else {
                                  speakText(msg.text, messages.findIndex(m => m.id === msg.id));
                                }
                              }}
                              className={cn(
                                "p-1.5 rounded-lg transition-colors flex items-center gap-1.5 text-[10px] font-bold uppercase",
                                currentlyPlayingIndex === messages.findIndex(m => m.id === msg.id)
                                  ? "bg-brand-green text-brand-dark" 
                                  : "bg-brand-light text-gray-500 hover:bg-brand-green/20 hover:text-brand-dark"
                              )}
                            >
                              {currentlyPlayingIndex === messages.findIndex(m => m.id === msg.id) ? (
                                <>
                                  <Volume2 size={12} className="animate-pulse" />
                                  <span>Arrêter</span>
                                </>
                              ) : (
                                <>
                                  <Play size={12} fill="currentColor" />
                                  <span>Réécouter</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}

                        {msg.isLanguagePrompt && !language && (
                          <div className="flex flex-col gap-3 mt-4">
                            <button 
                              onClick={() => handleLanguageSelect('fr')} 
                              className="group flex items-center gap-3 bg-white/60 backdrop-blur-xl border border-white/20 hover:border-brand-green/50 hover:bg-white/90 text-brand-dark py-3 px-4 rounded-2xl font-bold transition-all text-left shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0"
                            >
                              <span className="text-xl filter drop-shadow">🇫🇷</span>
                              <span className="text-xs md:text-sm font-display flex-grow">Français</span>
                              <span className="text-[9px] opacity-0 group-hover:opacity-100 transition-opacity bg-brand-green/10 text-brand-dark font-sans px-2 py-0.5 rounded-full uppercase">Sélectionner</span>
                            </button>
                            
                            <button 
                              onClick={() => handleLanguageSelect('mg')} 
                              className="group flex items-center gap-3 bg-brand-green/5 backdrop-blur-xl border border-brand-green/30 hover:border-brand-green/80 hover:bg-white/95 text-brand-dark py-3 px-4 rounded-2xl font-bold transition-all text-left shadow-lg ring-1 ring-brand-green/25 hover:-translate-y-0.5 active:translate-y-0 relative overflow-hidden"
                            >
                              <div className="absolute top-0 right-0 h-full w-24 bg-gradient-to-l from-brand-green/10 to-transparent pointer-events-none" />
                              <span className="text-xl filter drop-shadow">🇲🇬</span>
                              <span className="text-xs md:text-sm font-display flex-grow flex items-center justify-between">
                                <span>Malagasy</span>
                                <span className="text-[9px] text-brand-green uppercase tracking-widest bg-brand-green/10 px-2.5 py-0.5 rounded-full font-sans font-black animate-pulse">Tompoko</span>
                              </span>
                            </button>

                            <button 
                              onClick={() => handleLanguageSelect('en')} 
                              className="group flex items-center gap-3 bg-white/60 backdrop-blur-xl border border-white/20 hover:border-brand-green/50 hover:bg-white/90 text-brand-dark py-3 px-4 rounded-2xl font-bold transition-all text-left shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0"
                            >
                              <span className="text-xl filter drop-shadow">🇺🇸</span>
                              <span className="text-xs md:text-sm font-display flex-grow">English</span>
                              <span className="text-[9px] opacity-0 group-hover:opacity-100 transition-opacity bg-brand-green/10 text-brand-dark font-sans px-2 py-0.5 rounded-full uppercase">Select</span>
                            </button>
                          </div>
                        )}

                        {msg.isServicePrompt && !hasSelectedService && (
                          <div className="flex flex-col gap-2 mt-4">
                            {getServiceSuggestions(language).map((service) => (
                              <button 
                                key={service.id}
                                onClick={() => handleServiceClick(service)} 
                                className="bg-brand-light hover:bg-brand-green/20 text-brand-dark py-3 px-4 rounded-xl font-bold text-[11px] md:text-xs transition-colors text-left border border-black/5 flex items-center justify-between"
                              >
                                <span>{service.label}</span>
                              </button>
                            ))}
                          </div>
                        )}

                        {msg.isLeadFormPrompt && (
                          <div className="mt-4 p-4 rounded-xl bg-gray-50 border border-black/10 text-brand-dark space-y-3 shadow-inner">
                            {!leadFormState.isSubmitted ? (
                              <form onSubmit={(e) => { e.preventDefault(); submitLeadForm(); }} className="space-y-3">
                                <div>
                                  <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                                    {language === 'mg' ? "Anarana feno (Nom)" : "Nom complet"} <span className="text-red-500">*</span>
                                  </label>
                                  <input 
                                    type="text" 
                                    required
                                    value={leadFormState.name}
                                    onChange={(e) => setLeadFormState(prev => ({ ...prev, name: e.target.value }))}
                                    placeholder={language === 'mg' ? "Ohatra: Jean Rabe" : "Ex: Jean Dupont"}
                                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-brand-green/50 focus:outline-none text-brand-dark"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                                    {language === 'mg' ? "Laharana finday (Numéro)" : "Numéro de téléphone"} <span className="text-red-500">*</span>
                                  </label>
                                  <input 
                                    type="tel" 
                                    required
                                    value={leadFormState.phone}
                                    onChange={(e) => setLeadFormState(prev => ({ ...prev, phone: e.target.value }))}
                                    placeholder="Ex: +261 34 00 000 00"
                                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-brand-green/50 focus:outline-none text-brand-dark"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                                    {language === 'mg' ? "Toerana hanatanterahana ny tetikasa (Lieu)" : "Lieu du projet"} <span className="text-red-500">*</span>
                                  </label>
                                  <input 
                                    type="text" 
                                    required
                                    value={leadFormState.location}
                                    onChange={(e) => setLeadFormState(prev => ({ ...prev, location: e.target.value }))}
                                    placeholder={language === 'mg' ? "Ohatra: Antananarivo, Tamatave" : "Ex: Antananarivo, Tamatave"}
                                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-brand-green/50 focus:outline-none text-brand-dark"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                                    {language === 'mg' ? "Hafatra fampahafantarana (Accroche - miankina)" : "Message d'accroche (facultatif)"}
                                  </label>
                                  <textarea 
                                    value={leadFormState.optionalMessage}
                                    onChange={(e) => setLeadFormState(prev => ({ ...prev, optionalMessage: e.target.value }))}
                                    placeholder={language === 'mg' ? "Hafatra fanampiny..." : "Votre message d'introduction..."}
                                    rows={2}
                                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-brand-green/50 focus:outline-none resize-none text-brand-dark"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                                    {language === 'mg' ? "Antsipirihany efa voaisa (Demande précalculée)" : "Demande précalculée"}
                                  </label>
                                  <textarea 
                                    value={leadFormState.precalculatedDemand}
                                    onChange={(e) => setLeadFormState(prev => ({ ...prev, precalculatedDemand: e.target.value }))}
                                    rows={2}
                                    className="w-full bg-white/80 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-brand-green/50 focus:outline-none resize-none font-sans italic text-gray-600"
                                  />
                                </div>

                                <button
                                  type="submit"
                                  disabled={leadFormState.isSending}
                                  className="w-full bg-brand-dark text-brand-green font-bold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 hover:bg-brand-green hover:text-brand-dark transition-all disabled:opacity-50 shadow-md"
                                >
                                  {leadFormState.isSending ? (
                                    <>
                                      <Loader2 size={14} className="animate-spin" />
                                      <span>{language === 'mg' ? "Mandefa..." : "Enregistrement..."}</span>
                                    </>
                                  ) : (
                                    <>
                                      <CheckCircle2 size={14} />
                                      <span>{language === 'mg' ? "Alefaso ho an'i YAH" : "Confirmer et envoyer"}</span>
                                    </>
                                  )}
                                </button>
                              </form>
                            ) : (
                              <div className="text-center py-4 space-y-3">
                                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto text-green-600">
                                  <Check size={24} />
                                </div>
                                <div>
                                  <h4 className="font-bold text-sm text-gray-800">
                                    {language === 'mg' ? "Voaray soa aman-tsara! tompoko" : "Informations transmises !"}
                                  </h4>
                                  <p className="text-[10px] text-gray-500 mt-1 leading-relaxed">
                                    {language === 'mg' 
                                      ? "Hifandray aminao ao anatin'ny fotoana fohy indrindra izahay. Mankasitraka indrindra tompoko!" 
                                      : "Nous revenons vers vous dans les plus brefs délais... Merci pour votre confiance !"}
                                  </p>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => {
                                    const waMsg = `Bonjour YAH,\n\nVoici mes coordonnées :\n*Nom:* ${leadFormState.name}\n*Téléphone:* ${leadFormState.phone}\n*Lieu:* ${leadFormState.location}\n*Message d'accroche:* ${leadFormState.optionalMessage || 'Aucun'}\n*Demande sél:* ${leadFormState.precalculatedDemand}`;
                                    window.open(`https://wa.me/261340499999?text=${encodeURIComponent(waMsg)}`, '_blank');
                                  }}
                                  className="w-full mt-2 bg-[#25D366] text-white font-bold text-[11px] py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 hover:bg-[#20ba5a] transition-colors shadow"
                                >
                                  <MessageSquare size={13} fill="currentColor" />
                                  <span>{language === 'mg' ? "Miresaka mivantana amin'i YAH amin'ny WhatsApp" : "Ouvrir discussion WhatsApp"}</span>
                                </button>
                              </div>
                            )}
                          </div>
                        )}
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
                  {/* Suggested Questions */}
                  {hasSelectedService && (
                    <div className="flex gap-2 overflow-x-auto pb-4 pt-2 no-scrollbar items-center">
                      {suggestedQuestions.map((q) => (
                        <button
                          key={q.id}
                          onClick={() => {
                            setSuggestedQuestions([]);
                            handleSend(q.label);
                          }}
                          className="shrink-0 bg-white border border-black/5 px-4 py-2 rounded-full text-[10px] md:text-xs font-bold text-brand-dark hover:bg-brand-green hover:border-brand-green transition-all shadow-sm"
                        >
                          {q.label}
                        </button>
                      ))}

                      {/* Interactive Lead Generation Form Trigger */}
                      <button
                        onClick={() => triggerLeadForm()}
                        className="shrink-0 bg-brand-dark text-brand-green border border-brand-green/30 px-4 py-2 rounded-full text-[10px] md:text-xs font-bold hover:bg-brand-green hover:text-brand-dark transition-all shadow-md flex items-center gap-1.5 animate-pulse"
                      >
                        <span>📝</span>
                        <span>
                          {language === 'mg' ? "Handefa mombamomba (Rappel / Devis)" : "Laisser mes coordonnées (Rappel / Devis)"}
                        </span>
                      </button>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                {language && hasSelectedService && (
                  <div className="p-4 bg-white border-t border-black/5">
                    {selectedImage && (
                      <div className="mb-3 relative inline-block">
                        <img src={selectedImage} alt="Preview" className="h-16 w-16 object-cover rounded-xl border border-black/10" />
                        <button 
                          onClick={() => setSelectedImage(null)}
                          className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    )}
                    <div className="relative flex items-center gap-2">
                      <input
                        type="file"
                        accept="image/*"
                        ref={fileInputRef}
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isLoading}
                        className="w-10 h-10 shrink-0 bg-brand-light text-brand-dark rounded-xl flex items-center justify-center hover:bg-brand-green/20 transition-colors disabled:opacity-50"
                        title="Ajouter une image"
                      >
                        <Paperclip size={18} />
                      </button>
                      <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                        placeholder="Posez votre question..."
                        disabled={isLoading}
                        className="flex-grow bg-brand-light border border-black/5 rounded-2xl py-3 pl-4 pr-12 text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-brand-green/50 transition-all disabled:opacity-50"
                      />
                      <button
                        onClick={() => handleSend()}
                        disabled={(!input.trim() && !selectedImage) || isLoading}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-brand-dark text-brand-green rounded-xl flex items-center justify-center hover:bg-brand-green hover:text-brand-dark transition-all disabled:opacity-50"
                      >
                        <Send size={16} />
                      </button>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <p className="text-[8px] md:text-[10px] text-gray-400 font-medium uppercase tracking-widest">
                        Propulsé par MADAGASCAR DESIGNER AI
                      </p>
                      {isSpeaking && (
                        <div className="flex items-center gap-2">
                          <span className="text-[8px] md:text-[10px] text-brand-green font-bold uppercase tracking-widest animate-pulse">
                            Audio actif
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
            </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

