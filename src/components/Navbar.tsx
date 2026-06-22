import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Home, Briefcase, Layout, Map, FileText, Phone, User, Grid, Building2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useAuth, usePresentation } from '../App';
import { useSiteConfig } from '../contexts/SiteConfigContext';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const ArchitectureLogo = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 240 240" className={className} xmlns="http://www.w3.org/2000/svg">
    <g transform="translate(10, 10)">
      {/* Lime Green Outline Ring */}
      <path 
        d="M 170,195 C 220,190 235,140 215,90 C 190,30 110,0 80,20 C 30,50 -10,120 15,170 C 35,210 110,205 170,195 Z" 
        fill="none" 
        stroke="currentColor" 
        strokeWidth="6" 
      />
      {/* Dark Grey/Black Blob */}
      <path 
        d="M 160,210 C 230,200 245,110 205,50 C 170,-5 90,-10 50,40 C 20,80 -5,160 30,200 C 65,240 100,220 160,210 Z" 
        fill="#2A2A2A" 
      />
      {/* "Ma" text */}
      <text 
        x="120" 
        y="110" 
        fontFamily="sans-serif" 
        fontWeight="bold" 
        fontSize="85" 
        fill="currentColor" 
        textAnchor="middle"
        letterSpacing="-3"
      >
        Ma
      </text>
      {/* "Design" text */}
      <text 
        x="120" 
        y="178" 
        fontFamily="sans-serif" 
        fontWeight="bold" 
        fontSize="70" 
        fill="#FFFFFF" 
        textAnchor="middle"
        letterSpacing="-2"
      >
        Design
      </text>
    </g>
  </svg>
);

const iconMap: Record<string, any> = {
  home: Home,
  services: Briefcase,
  portfolio: Layout,
  pavage: Grid,
  architecture: Building2,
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
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300 px-4 md:px-6 py-2 md:py-4',
        scrolled ? 'bg-brand-dark/95 backdrop-blur-md shadow-lg py-1.5 md:py-3' : 'bg-transparent'
      )}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between px-2 md:px-6">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 md:w-14 md:h-14 bg-transparent flex items-center justify-center transform group-hover:scale-105 transition-all text-brand-green">
            <ArchitectureLogo className="w-10 h-10 md:w-14 md:h-14 drop-shadow-md" />
          </div>
          <div className="flex flex-col justify-center">
            <span className={cn("font-display font-black text-[12px] md:text-xl tracking-tighter leading-none flex items-center gap-1.5", (scrolled || isDarkHero) ? "text-white" : "text-brand-dark")}>
              MADAGASCAR <span className="text-brand-green">DESIGNER</span>
            </span>
            <span className="text-brand-green text-[7px] md:text-sm font-bold tracking-[0.25em] mt-0.5 uppercase opacity-90">
              Bâtir l'Avenir
            </span>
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
          <Link
            to="/espace-client"
            className={cn(
              "flex items-center justify-center p-2 rounded-full transition-colors",
              location.pathname === '/espace-client' 
                ? 'bg-brand-green/20 text-brand-green' 
                : (scrolled || isDarkHero) ? 'text-white hover:bg-white/10' : 'text-brand-dark hover:bg-black/5'
            )}
            title="Mon Espace"
          >
            <User size={20} />
          </Link>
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
              <Link
                to="/espace-client"
                onClick={() => setIsOpen(false)}
                className={cn(
                  'flex items-center gap-3 text-lg font-medium py-2',
                  location.pathname === '/espace-client' ? 'text-brand-green' : 'text-white'
                )}
              >
                <User size={20} />
                Espace Client
              </Link>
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
