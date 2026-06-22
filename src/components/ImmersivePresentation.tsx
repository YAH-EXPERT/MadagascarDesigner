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
    text: "Bonjour et bienvenue. Je suis l'assistante professionnelle de Madagascar Designer. Laissez-moi vous guider à travers notre univers."
  },
  {
    id: 'philosophy',
    path: '/',
    elementId: 'conviction',
    title: 'Notre Vision',
    text: "Notre conviction est simple : chaque projet est le rêve de toute une vie. Nous mettons une touche humaine et passionnée dans tout ce que nous créons pour vous."
  },
  {
    id: 'madesign',
    path: '/services',
    elementId: 'services-hero',
    title: 'Architecture & Design',
    text: "Découvrons ce que nous pouvons faire pour vous. De la première esquisse à l'aménagement final, nous vous accompagnons pas à pas pour que votre maison idéale prenne vie."
  },
  {
    id: 'vtm',
    path: '/services',
    elementId: '3d',
    title: 'Immersion Totale en 3D',
    text: "C'est notre grande spécialité. Avant même de construire, notre magie de la 3D à seulement 8000 Ariary le mètre carré vous permet de visiter votre futur espace. Vous vous y croirez déjà."
  },
  {
    id: 'ic',
    path: '/architecture-cle-en-main',
    elementId: 'turnkey-hero',
    title: 'Construction Clé en Main',
    text: "Nous ne faisons pas que dessiner. Nous proposons la construction clé en main. Nous gérons absolument tout votre chantier avec une exigence absolue sur la qualité des détails."
  },
  {
    id: 'pavage',
    path: '/pavage',
    elementId: 'pavage-hero',
    title: 'Pavage Auto-Bloquant',
    text: "Mettez en valeur votre extérieur avec notre collection spéciale de pavage auto-bloquant. Plus de vingt modèles au choix avec toutes les spécificités : piéton, poids lourds, et un vaste éventail de styles et de couleurs d'une résistance exceptionnelle."
  },
  {
    id: 'tech-ai',
    path: '/b2b',
    elementId: 'b2b-hero',
    title: 'Expertise B2B',
    text: "Pour nos clients professionnels, nous créons des environnements d'affaires, des commerces et des identités visuelles qui attirent et rassurent vos propres clients."
  },
  {
    id: 'vfx',
    path: '/portfolio',
    elementId: 'portfolio-hero',
    title: 'Nos Réalisations',
    text: "Nos créations parleront toujours mieux que moi. Regardez comment nous transformons les idées de nos clients en de véritables œuvres architecturales à travers Madagascar."
  },
  {
    id: 'real-estate',
    path: '/immobilier',
    elementId: 'real-estate-hero',
    title: 'Pôle Immobilier',
    text: "Vous cherchez encore la perle rare ? Nous sommes aussi là pour vous dénicher des terrains d'exception et sécuriser vos investissements immobiliers futurs."
  },
  {
    id: 'quote',
    path: '/devis',
    elementId: 'quote-hero',
    title: 'Parlons de Votre Projet',
    text: "Chaque grand projet débute par un simple échange. Dites-nous ce dont vous rêvez, et préparons ensemble un devis 100% sur mesure."
  },
  {
    id: 'contact',
    path: '/',
    elementId: 'contact',
    title: 'Je Suis À Votre Écoute',
    text: "Vous l'avez compris : de l'idée fondatrice jusqu'à la remise des clés, nous gérons tout. Contactez-nous dès maintenant, je serai ravie de vous répondre personnellement pour donner vie à votre projet sous la vision d'excellence de notre fondateur YAH."
  }
];

interface ImmersivePresentationProps {
  onClose: () => void;
}

const slowScrollTo = (targetY: number, duration: number = 2000): Promise<void> => {
  const startY = window.pageYOffset || window.scrollY;
  const change = targetY - startY;
  const startTime = performance.now();

  return new Promise<void>((resolve) => {
    function animate(currentTime: number) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Luxurious Cubic ease-in-out easing function
      const easing = progress < 0.5
        ? 4 * progress * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 3) / 2;

      window.scrollTo(0, startY + change * easing);

      if (elapsed < duration) {
        requestAnimationFrame(animate);
      } else {
        window.scrollTo(0, targetY);
        resolve();
      }
    }
    requestAnimationFrame(animate);
  });
};

export default function ImmersivePresentation({ onClose }: ImmersivePresentationProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasQuotaError, setHasQuotaError] = useState(false);
  const activeStepRef = useRef(currentStep);
  const isPlayingRef = useRef(isPlaying);
  const navigate = useNavigate();
  const location = useLocation();

  // Auto-minimize panel after 5 seconds to keep the app fluid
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

    const executeStep = async () => {
      // Create a promise for scrolling to the correct section
      const scrollPromise = (async () => {
        if (location.pathname !== step.path) {
          navigate(step.path);
          // Wait for the page to render so element can be accurately found
          await new Promise(resolve => setTimeout(resolve, 300));
        }

        const scrollToTarget = async (id: string, retries = 10): Promise<boolean> => {
          for (let i = 0; i < retries; i++) {
            const element = document.getElementById(id);
            if (element) {
              const headerOffset = 100;
              const elementPosition = element.getBoundingClientRect().top;
              const offsetPosition = Math.max(0, elementPosition + window.pageYOffset - headerOffset);

              // 2nd presentation uses a slower majestic scroll speed (3200ms) as requested by the user
              const isSecondPresentation = step.id === 'philosophy';
              const scrollDuration = isSecondPresentation ? 3200 : 1800;

              await slowScrollTo(offsetPosition, scrollDuration);
              // Wait for smooth scrolling to visually finish for precise reading start
              await new Promise(resolve => setTimeout(resolve, 300));
              return true;
            }
            await new Promise(resolve => setTimeout(resolve, 100));
          }
          return false;
        };

        if (step.elementId) {
          const success = await scrollToTarget(step.elementId);
          if (!success) {
            console.warn(`Element with ID ${step.elementId} not found after retries.`);
            await slowScrollTo(0, 1500);
            await new Promise(resolve => setTimeout(resolve, 350));
          }
        } else {
          await slowScrollTo(100, 1500);
          await new Promise(resolve => setTimeout(resolve, 350));
        }
      })();

      // Create a promise for generating the audio (while scrolling)
      const audioPromise = (async () => {
        let url = "browser-tts-fallback";
        if (navigator.onLine && !hasQuotaError) {
          try {
            url = await generateSpeech(step.text, 'Kore');
            if (url === "browser-tts-fallback") {
              setHasQuotaError(true);
            }
          } catch (e: any) {
            setHasQuotaError(true);
            console.warn("Gemini TTS failed for presentation, using browser fallback", e);
          }
        }
        return url;
      })();

      setIsAudioLoading(true);
      setError(null);

      // Wait for both scrolling and audio fetching to complete
      const [, audioUrl] = await Promise.all([scrollPromise, audioPromise]);

      // Check if this step is still the active one before proceeding
      if (activeStepRef.current !== stepIndex) {
        return;
      }

      setIsAudioLoading(false);

      try {
        if (audioUrl === "browser-tts-fallback") {
          if (window.speechSynthesis) {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(step.text);
            const voices = window.speechSynthesis.getVoices();
            const preferredVoices = ['Hortense', 'Audrey', 'Amélie', 'Google français', 'Aurelie', 'Margot', 'Denise'];
            const frVoices = voices.filter(v => v.lang.startsWith('fr'));
            const selectedVoice = frVoices.find(v => preferredVoices.some(p => v.name.includes(p))) || 
                                frVoices.find(v => v.name.includes('Premium') || v.name.includes('Natural') || v.name.includes('Female')) || 
                                frVoices[0];

            if (selectedVoice) {
              utterance.voice = selectedVoice;
            }

            utterance.lang = 'fr-FR';
            utterance.rate = 1.0; // Normal conversational speed
            utterance.pitch = 1.0;
            utterance.volume = isMuted ? 0 : 1.0;

            utterance.onend = () => {
              if (activeStepRef.current === stepIndex && isPlayingRef.current) {
                setTimeout(() => {
                  setCurrentStep(prev => prev + 1);
                }, 500); 
              }
            };

            utterance.onerror = (e) => {
               console.warn("Speech synthesis error", e);
               if (activeStepRef.current === stepIndex && isPlayingRef.current) {
                  setTimeout(() => {
                    setCurrentStep(prev => prev + 1);
                  }, 3000); 
               }
            };

            if (isPlayingRef.current) {
              window.speechSynthesis.speak(utterance);
            }
          } else {
            // Fallback if no speech synthesis
            if (activeStepRef.current === stepIndex && isPlayingRef.current) {
              setTimeout(() => {
                if (activeStepRef.current === stepIndex && isPlayingRef.current) {
                  setCurrentStep(prev => prev + 1);
                }
              }, 4000);
            }
          }
        } else {
          const newAudio = new Audio(audioUrl);
          newAudio.playbackRate = 1.0; // Ensure normal speed
          newAudio.muted = isMuted;
          setAudio(newAudio);
          
          newAudio.onended = () => {
            if (activeStepRef.current === stepIndex && isPlayingRef.current) {
              setTimeout(() => {
                setCurrentStep(prev => prev + 1);
              }, 500); 
            }
          };

          if (isPlayingRef.current) {
            const playPromise = newAudio.play();
            if (playPromise !== undefined) {
              try {
                await playPromise;
                // Pre-fetch next step audio in background
                if (stepIndex + 1 < steps.length && !hasQuotaError) {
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
        }
      } catch (err: any) {
        console.error("Presentation playback/audio error:", err);
        
        const isQuotaError = err?.message?.includes('429') || err?.message?.includes('RESOURCE_EXHAUSTED') || err?.message === 'QUOTA_EXCEEDED';
        
        if (isQuotaError) {
          setError(null);
          console.warn("Audio indisponible (quota atteint). Lecture du texte en cours... (fallback silencieux)");
        } else {
          setError(null);
          console.warn("Une erreur est survenue lors du chargement de l'audio. (fallback silencieux)");
        }

        if (activeStepRef.current === stepIndex && isPlayingRef.current) {
          setTimeout(() => {
            if (activeStepRef.current === stepIndex && isPlayingRef.current) {
              setCurrentStep(prev => prev + 1);
            }
          }, 4000);
        }
      } finally {
        if (activeStepRef.current === stepIndex) {
          setIsAudioLoading(false);
        }
      }
    };
    
    executeStep();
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
