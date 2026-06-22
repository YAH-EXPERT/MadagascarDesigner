import React, { createContext, useContext, useEffect, useState, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Chatbot from './components/Chatbot';
import ImmersivePresentation from './components/ImmersivePresentation';
import { auth, onAuthStateChanged, FirebaseUser } from './firebase';
import { AlertCircle, Loader2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { SiteConfigProvider } from './contexts/SiteConfigContext';
import { cn } from './lib/utils';
import { turboEngine } from './services/turbo-engine';

// Lazy load pages for better performance
const Home = lazy(() => import('./pages/Home'));
const Services = lazy(() => import('./pages/Services'));
const Portfolio = lazy(() => import('./pages/Portfolio'));
const RealEstate = lazy(() => import('./pages/RealEstate'));
const Quote = lazy(() => import('./pages/Quote'));
const ClientSpace = lazy(() => import('./pages/ClientSpace'));
const B2B = lazy(() => import('./pages/B2B'));
const Admin = lazy(() => import('./pages/Admin'));
const TurnkeyArchitecture = lazy(() => import('./pages/TurnkeyArchitecture'));
const Pavage = lazy(() => import('./pages/Pavage'));

const ADMIN_EMAIL = "madesign.architect3d@gmail.com";

// Loading Fallback
const PageLoader = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <Loader2 className="w-12 h-12 text-brand-green animate-spin" />
  </div>
);

// Error Boundary Component

// Error Boundary Component
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; error: any }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      let errorMessage = "Une erreur est survenue. Veuillez rafraîchir la page.";
      let isOfflineError = false;

      try {
        if (this.state.error && typeof this.state.error.message === 'string') {
          const msg = this.state.error.message;
          // Check for Firestore connection errors
          if (msg.includes("unavailable") || msg.includes("Could not reach Cloud Firestore backend")) {
            errorMessage = "Impossible de contacter le serveur. Veuillez vérifier votre connexion internet.";
            isOfflineError = true;
          }
          // Check if it's a JSON string from handleFirestoreError
          else if (msg.trim().startsWith('{')) {
            const parsedError = JSON.parse(msg);
            if (parsedError.error && parsedError.error.includes("insufficient permissions")) {
              errorMessage = "Vous n'avez pas les permissions nécessaires pour effectuer cette action.";
            } else if (parsedError.error && (parsedError.error.includes("unavailable") || parsedError.error.includes("offline"))) {
              errorMessage = "Le service est actuellement hors ligne. Vos données seront synchronisées dès le retour de la connexion.";
              isOfflineError = true;
            }
          }
        }
      } catch (e) {
        console.error("Error parsing error message:", e);
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-brand-light p-6">
          <div className="bg-white p-8 rounded-[32px] shadow-2xl border border-red-100 max-w-md w-full text-center">
            <div className={cn("w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6", isOfflineError ? "bg-amber-100" : "bg-red-100")}>
              {isOfflineError ? <AlertCircle className="text-amber-600" size={32} /> : <AlertCircle className="text-red-600" size={32} /> }
            </div>
            <h2 className="text-2xl font-display font-bold text-brand-dark mb-4">
              {isOfflineError ? "Connexion Interrompue" : "Oups !"}
            </h2>
            <p className="text-gray-600 mb-8">{errorMessage}</p>
            <button
              onClick={() => window.location.reload()}
              className="w-full bg-brand-dark text-white py-4 rounded-2xl font-bold hover:bg-brand-green hover:text-brand-dark transition-all"
            >
              {isOfflineError ? "Réessayer la connexion" : "Réessayer"}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

function PageWrapper({ children }: { children: React.ReactNode }) {
  const location = useLocation();

  useEffect(() => {
    // Turbo Engine: Track page view automatically
    turboEngine.trackPageView(location.pathname);
  }, [location.pathname]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.4 }}
    >
      {children}
    </motion.div>
  );
}
interface AuthContextType {
  user: FirebaseUser | null;
  isAuthReady: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType>({ user: null, isAuthReady: false, isAdmin: false });

export const useAuth = () => useContext(AuthContext);

// Presentation Context
interface PresentationContextType {
  isPresentationActive: boolean;
  setIsPresentationActive: (active: boolean) => void;
}

const PresentationContext = createContext<PresentationContextType>({
  isPresentationActive: false,
  setIsPresentationActive: () => {},
});

export const usePresentation = () => useContext(PresentationContext);

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isPresentationActive, setIsPresentationActive] = useState(false);

  useEffect(() => {
    // Global iOS/Safari audio context unlocker
    const unlockAudio = () => {
      if (window.speechSynthesis) {
        const silentUtterance = new SpeechSynthesisUtterance('');
        silentUtterance.volume = 0;
        window.speechSynthesis.speak(silentUtterance);
      }
      // Remove listeners once unlocked
      window.removeEventListener('click', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
    };
    window.addEventListener('click', unlockAudio);
    window.addEventListener('touchstart', unlockAudio);
    
    return () => {
      window.removeEventListener('click', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsAdmin(currentUser?.email === ADMIN_EMAIL);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (isPresentationActive) {
      document.body.classList.add('presentation-active');
    } else {
      document.body.classList.remove('presentation-active');
    }
  }, [isPresentationActive]);

  return (
    <ErrorBoundary>
      <AuthContext.Provider value={{ user, isAuthReady, isAdmin }}>
        <SiteConfigProvider>
          <PresentationContext.Provider value={{ isPresentationActive, setIsPresentationActive }}>
            <Router>
              <div className="flex flex-col min-h-screen overflow-x-hidden max-w-full">
                <Navbar />
                <main className="flex-grow">
                  <Suspense fallback={<PageLoader />}>
                    <AnimatePresence mode="popLayout">
                      <Routes>
                        <Route path="/" element={<PageWrapper><Home /></PageWrapper>} />
                        <Route path="/services" element={<PageWrapper><Services /></PageWrapper>} />
                        <Route path="/portfolio" element={<PageWrapper><Portfolio /></PageWrapper>} />
                        <Route path="/immobilier" element={<PageWrapper><RealEstate /></PageWrapper>} />
                        <Route path="/devis" element={<PageWrapper><Quote /></PageWrapper>} />
                        <Route path="/espace-client" element={<PageWrapper><ClientSpace /></PageWrapper>} />
                        <Route path="/b2b" element={<PageWrapper><B2B /></PageWrapper>} />
                        <Route path="/admin" element={<PageWrapper><Admin /></PageWrapper>} />
                        <Route path="/architecture-cle-en-main" element={<PageWrapper><TurnkeyArchitecture /></PageWrapper>} />
                        <Route path="/pavage" element={<PageWrapper><Pavage /></PageWrapper>} />
                        <Route path="/contact" element={<PageWrapper><Home /></PageWrapper>} />
                      </Routes>
                    </AnimatePresence>
                  </Suspense>
                </main>
                <Footer />
                <Chatbot />
                <AnimatePresence>
                  {isPresentationActive && (
                    <ImmersivePresentation onClose={() => setIsPresentationActive(false)} />
                  )}
                </AnimatePresence>
              </div>
            </Router>
          </PresentationContext.Provider>
        </SiteConfigProvider>
      </AuthContext.Provider>
    </ErrorBoundary>
  );
}
