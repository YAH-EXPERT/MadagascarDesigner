import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Home, Briefcase, Layout, Map, FileText, Phone } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useAuth, usePresentation } from '../App';
import { useSiteConfig } from '../contexts/SiteConfigContext';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const iconMap: Record<string, any> = {
  home: Home,
  services: Briefcase,
  portfolio: Layout,
  immobilier: Map,
  devis: FileText,
  b2b: Phone,
  contact: Phone,
  'espace-client': Phone,
};

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const { isPresentationActive } = usePresentation();
  const { isAdmin } = useAuth();
  const { config } = useSiteConfig();

  const visibleLinks = config.pages
    .filter(p => p.visible)
    .map(p => ({
      ...p,
      icon: iconMap[p.id] || Home
    }));

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  if (isPresentationActive) return null;

  const isHomePage = location.pathname === '/';
  const isDarkHero = isHomePage && !scrolled;

  return (
    <nav
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300 px-6 py-4',
        scrolled ? 'bg-brand-dark/95 backdrop-blur-md shadow-lg py-3' : 'bg-transparent'
      )}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between px-4 md:px-6">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 md:w-10 md:h-10 bg-brand-green rounded-lg flex items-center justify-center transform group-hover:rotate-12 transition-transform">
            <span className="text-brand-dark font-bold text-base md:text-xl">M</span>
          </div>
          <div className="flex flex-col">
            <span className={cn("font-display font-bold text-xs md:text-lg leading-none", (scrolled || isDarkHero) ? "text-white" : "text-brand-dark")}>
              MADAGASCAR DESIGNER
            </span>
            <span className="text-brand-green text-[8px] md:text-xs font-medium tracking-widest">VOTRE RÊVE EN RÉALITÉ</span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-8">
          {visibleLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={cn(
                'text-sm font-medium transition-colors hover:text-brand-green',
                location.pathname === link.path 
                  ? 'text-brand-green' 
                  : (scrolled || isDarkHero) ? 'text-white' : 'text-brand-dark'
              )}
            >
              {link.name}
            </Link>
          ))}
          {isAdmin && (
            <Link
              to="/admin"
              className={cn(
                'text-sm font-medium transition-colors hover:text-brand-green',
                location.pathname === '/admin' 
                  ? 'text-brand-green' 
                  : (scrolled || isDarkHero) ? 'text-white' : 'text-brand-dark'
              )}
            >
              Admin
            </Link>
          )}
          <Link
            to="/devis"
            className="bg-brand-green text-brand-dark px-5 py-2 rounded-full text-sm font-bold hover:bg-white transition-colors"
          >
            DEVIS GRATUIT
          </Link>
        </div>

        {/* Mobile Menu Toggle */}
        <button
          className={cn("md:hidden p-2", (scrolled || isDarkHero) ? "text-white" : "text-brand-dark")}
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? <X size={28} /> : <Menu size={28} />}
        </button>
      </div>

      {/* Mobile Nav */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-full left-0 right-0 bg-brand-dark border-t border-white/10 p-6 md:hidden"
          >
            <div className="flex flex-col gap-4">
              {visibleLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setIsOpen(false)}
                  className={cn(
                    'flex items-center gap-3 text-lg font-medium py-2',
                    location.pathname === link.path ? 'text-brand-green' : 'text-white'
                  )}
                >
                  <link.icon size={20} />
                  {link.name}
                </Link>
              ))}
              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setIsOpen(false)}
                  className={cn(
                    'flex items-center gap-3 text-lg font-medium py-2',
                    location.pathname === '/admin' ? 'text-brand-green' : 'text-white'
                  )}
                >
                  <Layout size={20} />
                  Admin
                </Link>
              )}
              <Link
                to="/devis"
                onClick={() => setIsOpen(false)}
                className="bg-brand-green text-brand-dark px-6 py-3 rounded-xl text-center font-bold mt-4"
              >
                DEMANDER UN DEVIS
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
