import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Volume2, VolumeX, Play, SkipForward, SkipBack, Minimize2, Maximize2, Pause, User, AlertCircle } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { cn } from '../lib/utils';
import { generateSpeech } from '../services/tts';

interface Step {
  id: string;
  path: string;
  elementId?: string;
  text: string;
  title: string;
}

const steps: Step[] = [
  {
    id: 'welcome',
    path: '/',
    elementId: 'hero',
    title: 'Bienvenue chez MADAGASCAR DESIGNER',
    text: "Bienvenue dans l'univers d'exception de MADAGASCAR DESIGNER. Je suis votre guide privé. Notre cabinet d'architecture et de design sublime vos visions les plus ambitieuses en chefs-d'œuvre durables et élégants."
  },
  {
    id: 'philosophy',
    path: '/',
    elementId: 'services',
    title: 'Notre Philosophie',
    text: "Notre approche repose sur l'harmonie parfaite entre l'esthétique contemporaine, l'innovation technique et le respect de l'environnement. Chaque projet est une signature unique, pensée pour sublimer votre quotidien."
  },
  {
    id: 'services',
    path: '/services',
    elementId: 'services-hero',
    title: 'Nos Services Experts',
    text: "Découvrons à présent nos services. De la conception architecturale à la décoration d'intérieur, en passant par l'aménagement paysager, nous vous offrons un accompagnement sur-mesure et clé en main."
  },
  {
    id: '3d-modeling',
    path: '/services',
    elementId: '3d',
    title: 'La Magie de la 3D',
    text: "Grâce à notre expertise en modélisation 3D et en rendus photoréalistes, vous avez le privilège de visiter virtuellement votre futur espace et d'en apprécier chaque détail avant même le début des travaux."
  },
  {
    id: 'portfolio',
    path: '/portfolio',
    elementId: 'portfolio-hero',
    title: 'Nos Réalisations',
    text: "Voici notre portfolio. Explorez nos réalisations prestigieuses : villas contemporaines, espaces commerciaux innovants et résidences de luxe. Chaque image témoigne de notre exigence et de notre passion pour le design."
  },
  {
    id: 'real-estate',
    path: '/immobilier',
    elementId: 'real-estate-hero',
    title: 'Pôle Immobilier',
    text: "Notre pôle immobilier vous ouvre les portes de biens d'exception à Madagascar. Nous sélectionnons rigoureusement des propriétés alliant potentiel d'investissement, prestige et emplacements privilégiés."
  },
  {
    id: 'b2b',
    path: '/b2b',
    elementId: 'b2b-hero',
    title: 'Solutions pour Professionnels',
    text: "Pour les entreprises, MADAGASCAR DESIGNER déploie des solutions B2B stratégiques. Nous concevons des espaces de travail ergonomiques et des concepts commerciaux qui renforcent votre image de marque."
  },
  {
    id: 'client-space',
    path: '/espace-client',
    elementId: 'client-space-hero',
    title: 'Votre Espace Privilège',
    text: "La transparence est au cœur de notre relation. Via votre Espace Client sécurisé, suivez l'avancement de votre chantier en temps réel, consultez vos documents et échangez directement avec nos équipes."
  },
  {
    id: 'quote',
    path: '/devis',
    elementId: 'quote-hero',
    title: 'Concrétisons Votre Projet',
    text: "Prêt à donner vie à votre rêve ? Notre formulaire de devis est le point de départ de notre collaboration. Détaillez vos attentes, et nos experts vous proposeront une étude personnalisée."
  },
  {
    id: 'contact',
    path: '/',
    elementId: 'contact',
    title: 'À Très Bientôt',
    text: "Merci d'avoir suivi cette visite guidée. Chez MADAGASCAR DESIGNER, votre rêve devient réalité. N'hésitez pas à nous contacter pour toute question. À très bientôt !"
  }
];

interface ImmersivePresentationProps {
  onClose: () => void;
}

export default function ImmersivePresentation({ onClose }: ImmersivePresentationProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const activeStepRef = useRef(currentStep);
  const isPlayingRef = useRef(isPlaying);
  const navigate = useNavigate();
  const location = useLocation();

  // Auto-minimize panel after 5 seconds
  useEffect(() => {
    setIsMinimized(false);
    const timer = setTimeout(() => {
      setIsMinimized(true);
    }, 5000);
    return () => clearTimeout(timer);
  }, [currentStep]);

  // Cancel speech synthesis on step change
  useEffect(() => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }, [currentStep]);

  // Keep refs in sync
  useEffect(() => {
    activeStepRef.current = currentStep;
  }, [currentStep]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
    if (audio) {
      if (isPlaying) {
        const playPromise = audio.play();
        if (playPromise !== undefined) {
          playPromise.catch(error => {
            if (error.name !== 'AbortError') {
              console.error("Playback error:", error);
            }
          });
        }
      } else {
        audio.pause();
      }
    }
  }, [isPlaying, audio]);

  const lastPlayedStepRef = useRef<number>(-1);

  const playStep = useCallback(async (stepIndex: number) => {
    if (stepIndex >= steps.length || stepIndex === lastPlayedStepRef.current) {
      if (stepIndex >= steps.length) onClose();
      return;
    }

    lastPlayedStepRef.current = stepIndex;
    const step = steps[stepIndex];

    // Navigate to the correct page if not already there
    if (location.pathname !== step.path) {
      navigate(step.path);
      // Wait for the page to render before scrolling - 1.5s to be safe with AnimatePresence
      await new Promise(resolve => setTimeout(resolve, 1500));
    } else {
      // Small delay to let the user see the current step's title before scrolling
      await new Promise(resolve => setTimeout(resolve, 300));
    }

    // Scroll to element if specified, with retries
    const scrollToTarget = async (id: string, retries = 5): Promise<boolean> => {
      for (let i = 0; i < retries; i++) {
        const element = document.getElementById(id);
        if (element) {
          // Calculate offset to account for the pinned control panel at the top
          const headerOffset = 100; 
          const elementPosition = element.getBoundingClientRect().top;
          const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

          window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth'
          });
          return true;
        }
        await new Promise(resolve => setTimeout(resolve, 300));
      }
      return false;
    };

    if (step.elementId) {
      const success = await scrollToTarget(step.elementId);
      if (!success) {
        console.warn(`Element with ID ${step.elementId} not found after retries.`);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else {
      // If no elementId, scroll to a meaningful part of the page (just below the header)
      window.scrollTo({ top: 100, behavior: 'smooth' });
    }

    // Small message/delay before starting audio
    setIsAudioLoading(true);
    setError(null);
    // Give user a moment to see the section before audio starts
    await new Promise(resolve => setTimeout(resolve, 1200));
    
    try {
      const audioUrl = await generateSpeech(step.text, 'Kore');
      
      // Check if this step is still the active one after the async call
      if (activeStepRef.current !== stepIndex) {
        return;
      }

      // Handle browser TTS fallback
      if (audioUrl === "browser-tts-fallback") {
        if (window.speechSynthesis) {
          const utterance = new SpeechSynthesisUtterance(step.text);
          utterance.lang = 'fr-FR';
          utterance.rate = 0.9;
          
          utterance.onend = () => {
            if (activeStepRef.current === stepIndex && isPlayingRef.current) {
              setTimeout(() => {
                setCurrentStep(prev => prev + 1);
              }, 1500);
            }
          };

          if (isPlayingRef.current) {
            window.speechSynthesis.speak(utterance);
          }
          setIsAudioLoading(false);
          return;
        } else {
          throw new Error("QUOTA_EXCEEDED");
        }
      }

      const newAudio = new Audio(audioUrl);
      newAudio.muted = isMuted;
      setAudio(newAudio);
      
      newAudio.onended = () => {
        if (activeStepRef.current === stepIndex && isPlayingRef.current) {
          setTimeout(() => {
            setCurrentStep(prev => prev + 1);
          }, 1500);
        }
      };

      if (isPlayingRef.current) {
        const playPromise = newAudio.play();
        if (playPromise !== undefined) {
          try {
            await playPromise;
            // Pre-fetch next step audio in background
            if (stepIndex + 1 < steps.length) {
              generateSpeech(steps[stepIndex + 1].text, 'Kore').catch(() => {});
            }
          } catch (error: any) {
            if (error.name === 'AbortError') {
              console.log("Playback interrupted (expected during step change)");
            } else {
              throw error;
            }
          }
        }
      }
    } catch (err: any) {
      console.error("Presentation error:", err);
      
      const isQuotaError = err?.message?.includes('429') || err?.message?.includes('RESOURCE_EXHAUSTED') || err?.message === 'QUOTA_EXCEEDED';
      
      if (isQuotaError) {
        setError("Audio indisponible (quota atteint). Lecture du texte en cours...");
      } else {
        setError("Une erreur est survenue lors du chargement de l'audio.");
      }

      // Fallback: wait based on text length and move to next step
      if (activeStepRef.current === stepIndex && isPlayingRef.current) {
        // Calculate reading time: ~200ms per word, minimum 4s
        const wordCount = step.text.split(' ').length;
        const readingTime = Math.max(4000, wordCount * 250);
        
        setTimeout(() => {
          if (activeStepRef.current === stepIndex && isPlayingRef.current) {
            setCurrentStep(prev => prev + 1);
          }
        }, readingTime);
      }
    } finally {
      if (activeStepRef.current === stepIndex) {
        setIsAudioLoading(false);
      }
    }
  }, [onClose, isMuted, location.pathname, navigate]);

  useEffect(() => {
    playStep(currentStep);
  }, [currentStep, playStep]);

  useEffect(() => {
    return () => {
      if (audio) {
        audio.pause();
        audio.src = '';
      }
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [audio]);

  useEffect(() => {
    if (audio) {
      audio.muted = isMuted;
    }
  }, [isMuted, audio]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] pointer-events-none"
    >
      {/* Luxury Gold Glow Container */}
      <div className="gold-glow-container">
        <div className="sweeping-light-beam" />
        <div className="sweeping-light-beam" style={{ animationDelay: '4s', animationDuration: '10s' }} />
        
        {/* Golden Sand (Pailleté) */}
        {[...Array(40)].map((_, i) => (
          <div 
            key={`sand-${i}`}
            className="gold-sand"
            style={{
              left: `${Math.random() * 100}%`,
              bottom: `-${Math.random() * 20}%`,
              '--duration': `${Math.random() * 3 + 4}s`,
              animationDelay: `${Math.random() * 5}s`
            } as any}
          />
        ))}

        {/* Golden Vectors (Sharp light lines) */}
        {[...Array(6)].map((_, i) => (
          <div 
            key={`vector-${i}`}
            className="gold-vector"
            style={{
              left: `${i * 15 + 10}%`,
              top: `${Math.random() * 30}%`,
              '--duration': `${Math.random() * 3 + 3}s`,
              animationDelay: `${i * 0.8}s`
            } as any}
          />
        ))}
      </div>

      {/* Overlay for focus - extremely light now for maximum site visibility */}
      <motion.div 
        animate={{ opacity: 1 }}
        className="absolute inset-0 bg-brand-dark/5" 
      />

      {/* Control Panel - Pinned to Top */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 w-full max-w-4xl px-4 md:px-6 pointer-events-auto">
        <motion.div
          layout
          initial={{ y: -50, opacity: 0 }}
          animate={{ 
            y: 0, 
            opacity: 1,
            padding: isMinimized ? '12px 24px' : '24px 40px'
          }}
          className="bg-[#1a1a1a]/95 rounded-[32px] md:rounded-[40px] shadow-[0_20px_60px_rgba(0,0,0,0.8)] border border-[#D4AF37]/30 transition-all duration-500 overflow-hidden"
        >
          {/* Background decorative elements */}
          <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/2 w-64 h-64 bg-[#D4AF37]/5 rounded-full pointer-events-none" />

          <div className="flex items-center justify-between relative z-10 gap-4">
            <div className="flex items-center gap-3 md:gap-6 flex-1 min-w-0">
              {/* Guide Avatar */}
              <div className={cn(
                "relative flex-shrink-0 transition-all duration-500",
                isMinimized ? "w-10 h-10 md:w-12 md:h-12" : "w-16 h-16 md:w-20 md:h-20"
              )}>
                <div className="absolute inset-0 bg-[#D4AF37]/20 rounded-full animate-ping" />
                <div className="absolute inset-0 bg-gradient-to-br from-[#D4AF37] to-[#996515] rounded-full flex items-center justify-center border-2 border-[#D4AF37]/40 shadow-lg overflow-hidden">
                  <User className="text-white" size={isMinimized ? 20 : 32} />
                </div>
                {/* Voice wave animation */}
                {!isAudioLoading && isPlaying && (
                  <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 flex gap-0.5 h-3 md:h-4 items-end">
                    {[0, 1, 2, 3, 4].map(i => (
                      <motion.div
                        key={i}
                        animate={{ height: [4, 12, 4] }}
                        transition={{ repeat: Infinity, duration: 0.5, delay: i * 0.1 }}
                        className="w-0.5 md:w-1 bg-[#D4AF37] rounded-full"
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <h3 className={cn(
                  "text-white font-display font-bold transition-all leading-tight truncate",
                  isMinimized ? "text-sm md:text-lg" : "text-lg md:text-3xl"
                )}>
                  {steps[currentStep]?.title}
                </h3>
                {!isMinimized && (
                  <div className="flex items-center gap-2 md:gap-3 mt-1 md:mt-2">
                    <span className="text-[#D4AF37] text-[8px] md:text-[10px] font-bold uppercase tracking-[0.2em] whitespace-nowrap">
                      Guide Virtuel Premium
                    </span>
                    <div className="h-px w-4 md:w-8 bg-[#D4AF37]/30" />
                    <span className="text-white/50 text-[8px] md:text-[10px] font-medium whitespace-nowrap">
                      Étape {currentStep + 1} / {steps.length}
                    </span>
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-2 md:gap-3 flex-shrink-0">
              <div className="flex items-center bg-white/5 rounded-xl md:rounded-2xl p-0.5 md:p-1 border border-white/10">
                <button
                  onClick={() => setIsMinimized(!isMinimized)}
                  className="p-1.5 md:p-2.5 hover:bg-white/10 rounded-lg md:rounded-xl transition-all text-white/70 hover:text-white"
                  title={isMinimized ? "Agrandir" : "Réduire"}
                >
                  {isMinimized ? <Maximize2 size={16} /> : <Minimize2 size={16} />}
                </button>
                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className="p-1.5 md:p-2.5 hover:bg-white/10 rounded-lg md:rounded-xl transition-all text-white/70 hover:text-white"
                  title={isMuted ? "Activer le son" : "Couper le son"}
                >
                  {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                </button>
              </div>

              <div className="flex items-center bg-[#D4AF37]/10 rounded-xl md:rounded-2xl p-0.5 md:p-1 border border-[#D4AF37]/20">
                <button
                  onClick={() => setCurrentStep(prev => Math.max(0, prev - 1))}
                  disabled={currentStep === 0}
                  className="p-1.5 md:p-2.5 hover:bg-[#D4AF37]/20 rounded-lg md:rounded-xl transition-all text-[#D4AF37] disabled:opacity-30"
                  title="Étape précédente"
                >
                  <SkipBack size={16} />
                </button>
                
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className={cn(
                    "bg-[#D4AF37] text-brand-dark rounded-lg md:rounded-xl hover:scale-105 transition-all shadow-[0_0_20px_rgba(212,175,55,0.4)]",
                    isMinimized ? "p-1.5 md:p-2" : "p-2 md:p-3"
                  )}
                  title={isPlaying ? "Pause" : "Lecture"}
                >
                  {isPlaying ? <Pause size={isMinimized ? 14 : 18} fill="currentColor" /> : <Play size={isMinimized ? 14 : 18} fill="currentColor" />}
                </button>

                <button
                  onClick={() => setCurrentStep(prev => prev + 1)}
                  disabled={currentStep === steps.length - 1}
                  className="p-1.5 md:p-2.5 hover:bg-[#D4AF37]/20 rounded-lg md:rounded-xl transition-all text-[#D4AF37] disabled:opacity-30"
                  title="Étape suivante"
                >
                  <SkipForward size={16} />
                </button>
              </div>
              
              <button
                onClick={onClose}
                className="p-2 md:p-3 bg-white/5 text-white/50 rounded-xl md:rounded-2xl hover:bg-red-500/20 hover:text-red-500 transition-all border border-white/10"
                title="Quitter la présentation"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          <AnimatePresence>
            {!isMinimized && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden relative z-10"
              >
                {/* Progress Bar Container */}
                <div className="mt-6 md:mt-8 mb-4 md:mb-6">
                  <div className="flex justify-between text-[8px] md:text-[10px] text-white/40 mb-1.5 md:mb-2 font-medium uppercase tracking-widest">
                    <span>Progression</span>
                    <span>{Math.round(((currentStep + 1) / steps.length) * 100)}%</span>
                  </div>
                  <div 
                    className="h-1.5 md:h-2 bg-white/5 rounded-full overflow-hidden cursor-pointer group relative"
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const x = e.clientX - rect.left;
                      const percentage = x / rect.width;
                      const step = Math.floor(percentage * steps.length);
                      setCurrentStep(Math.min(steps.length - 1, Math.max(0, step)));
                    }}
                  >
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
                      className="h-full bg-gradient-to-r from-[#996515] to-[#D4AF37] relative shadow-[0_0_15px_rgba(212,175,55,0.5)]"
                    >
                      <div className="absolute right-0 top-0 bottom-0 w-1 bg-white shadow-[0_0_10px_white]" />
                    </motion.div>
                  </div>
                </div>

                <div className="relative">
                  <div className="absolute -left-3 md:-left-4 top-0 bottom-0 w-0.5 md:w-1 bg-[#D4AF37]/30 rounded-full" />
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={currentStep}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="text-white/90 italic text-base md:text-xl leading-relaxed pl-3 md:pl-4 font-light"
                    >
                      "{steps[currentStep]?.text}"
                    </motion.p>
                  </AnimatePresence>
                </div>

                {error && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-6 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex flex-col gap-3 text-red-400 text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <AlertCircle size={18} />
                      <span>{error}</span>
                    </div>
                    <button 
                      onClick={() => playStep(currentStep)}
                      className="self-start px-4 py-2 bg-red-500/20 hover:bg-red-500/30 rounded-xl font-bold transition-all text-xs uppercase tracking-widest"
                    >
                      Réessayer l'audio
                    </button>
                  </motion.div>
                )}

                {isAudioLoading && !error && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="mt-8 flex items-center justify-center gap-4 text-[#D4AF37]/60"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-[0.3em] animate-pulse">
                      Génération de la voix Premium
                    </span>
                    <div className="flex gap-1.5 items-end h-6">
                      {[0, 1, 2, 3, 4].map(i => (
                        <motion.div
                          key={i}
                          animate={{ height: [4, 24, 4] }}
                          transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.15 }}
                          className="w-1.5 bg-[#D4AF37] rounded-full"
                        />
                      ))}
                    </div>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </motion.div>
  );
}
