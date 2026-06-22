import { Mail, Phone, MapPin, Facebook, Instagram, Linkedin, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePresentation } from '../App';
import { useSiteConfig } from '../contexts/SiteConfigContext';

export default function Footer() {
  const { isPresentationActive } = usePresentation();
  const { config } = useSiteConfig();
  if (isPresentationActive) return null;

  return (
    <footer className="bg-brand-dark text-white pt-12 md:pt-20 pb-8 md:pb-10 px-6">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-12 mb-12 md:mb-16">
        {/* Brand Info */}
        <div className="space-y-6">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 bg-brand-green/20 rounded-lg flex items-center justify-center transform group-hover:scale-105 transition-all text-brand-green border border-brand-green/30">
              <svg viewBox="0 0 240 240" className="w-6 h-6" xmlns="http://www.w3.org/2000/svg">
                <g fill="currentColor">
                  {/* Sun / Horizon geometric element */}
                  <circle cx="160" cy="90" r="35" fill="currentColor" opacity="0.15" />
                  
                  {/* Central Tower (Highest) */}
                  <path d="M90,200 L90,90 L125,90 L125,200 Z" />
                  <path d="M125,90 L125,70 L90,90 Z" /> {/* Angled roof */}
                  
                  {/* Left Building */}
                  <path d="M48,200 L48,135 L82,135 L82,200 Z" opacity="0.85" />
                  
                  {/* Right Building */}
                  <path d="M133,200 L133,120 L168,120 L168,200 Z" opacity="0.75" />
                  <path d="M133,120 L150,105 L168,120 Z" /> {/* Pointed roof */}

                  {/* Far Right Low Building */}
                  <path d="M176,200 L176,155 L200,155 L200,200 Z" opacity="0.6" />
                  
                  {/* Crane Mast */}
                  <rect x="68" y="30" width="4" height="105" opacity="0.9" />
                  
                  {/* Crane Spire */}
                  <path d="M70,10 L64,30 L76,30 Z" opacity="0.9" />
                  
                  {/* Crane Front Jib */}
                  <rect x="72" y="30" width="105" height="4" opacity="0.9" />
                  
                  {/* Crane Back Jib / Counterweight */}
                  <rect x="35" y="30" width="33" height="4" opacity="0.9" />
                  <rect x="35" y="34" width="10" height="8" opacity="0.9" />
                  
                  {/* Crane Cables */}
                  <line x1="70" y1="10" x2="140" y2="30" stroke="currentColor" strokeWidth="1.2" opacity="0.8" />
                  <line x1="70" y1="10" x2="40" y2="30" stroke="currentColor" strokeWidth="1.2" opacity="0.8" />
                  
                  {/* Lifting Cable & Load */}
                  <line x1="150" y1="34" x2="150" y2="80" stroke="currentColor" strokeWidth="1" strokeDasharray="3,2" />
                  <rect x="140" y="80" width="20" height="15" fill="none" stroke="currentColor" strokeWidth="2" />
                  <line x1="140" y1="87" x2="160" y2="87" stroke="currentColor" strokeWidth="1" />
                  <line x1="150" y1="80" x2="150" y2="95" stroke="currentColor" strokeWidth="1" />

                  {/* Base Foundation line */}
                  <rect x="30" y="200" width="180" height="4" />
                  
                  {/* Minimal grid lines to represent structure/blueprint */}
                  <line x1="98" y1="110" x2="98" y2="185" stroke="#fff" strokeWidth="1.5" opacity="0.4" />
                  <line x1="117" y1="110" x2="117" y2="185" stroke="#fff" strokeWidth="1.5" opacity="0.4" />
                  
                  <line x1="56" y1="150" x2="56" y2="185" stroke="#fff" strokeWidth="1.5" opacity="0.3" />
                  <line x1="74" y1="150" x2="74" y2="185" stroke="#fff" strokeWidth="1.5" opacity="0.3" />
                  
                  <line x1="143" y1="135" x2="143" y2="185" stroke="#fff" strokeWidth="1.5" opacity="0.3" />
                  <line x1="158" y1="135" x2="158" y2="185" stroke="#fff" strokeWidth="1.5" opacity="0.3" />
                </g>
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="font-display font-black text-[12px] md:text-xl tracking-tight leading-none text-white">
                MADAGASCAR DESIGNER
              </span>
              <span className="text-brand-green text-[7px] md:text-sm font-bold tracking-[0.25em] mt-0.5 uppercase opacity-90">
                Bâtir l'Avenir
              </span>
            </div>
          </Link>
          <p className="text-gray-400 text-[10px] md:text-xs md:text-sm leading-relaxed">
            Expert international en architecture, modélisation 3D et immobilier haut de gamme à Madagascar. Nous transformons vos visions en réalités tangibles.
          </p>
          <div className="flex items-center gap-4">
            <a href="#" className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-brand-green hover:text-brand-dark transition-all">
              <Facebook size={18} />
            </a>
            <a href="#" className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-brand-green hover:text-brand-dark transition-all">
              <Instagram size={18} />
            </a>
            <a href="#" className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-brand-green hover:text-brand-dark transition-all">
              <Linkedin size={18} />
            </a>
          </div>
        </div>

        {/* Quick Links */}
        <div>
          <h3 className="font-display font-bold text-base md:text-lg mb-6 text-white uppercase tracking-wider">Navigation</h3>
          <ul className="space-y-4">
            {config.pages.filter(p => p.visible).map((link) => (
              <li key={link.id}>
                <Link 
                  to={link.path} 
                  className="text-gray-400 hover:text-brand-green transition-colors flex items-center gap-2 group"
                >
                  <ArrowRight size={14} className="opacity-0 group-hover:opacity-100 -ml-4 group-hover:ml-0 transition-all" />
                  {link.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Services */}
        <div>
          <h3 className="font-display font-bold text-base md:text-lg mb-6 text-white uppercase tracking-wider">Nos Services</h3>
          <ul className="space-y-4">
            {[
              'Architecture clé en main',
              'Modélisation 3D',
              'Bureau d’études',
              'Aménagement urbain',
              'Paysagisme',
              'Vente de terrains'
            ].map((item) => (
              <li key={item} className="text-gray-400 text-[10px] md:text-xs md:text-sm">
                {item}
              </li>
            ))}
          </ul>
        </div>

        {/* Contact Info */}
        <div>
          <h3 className="font-display font-bold text-base md:text-lg mb-6 text-white uppercase tracking-wider">Contact</h3>
          <ul className="space-y-6">
            <li className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-brand-green/10 flex items-center justify-center shrink-0">
                <Phone size={18} className="text-brand-green" />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] md:text-xs text-gray-500 uppercase font-bold">Téléphone</span>
                <a href="tel:+261340499999" className="text-white hover:text-brand-green transition-colors">+261 34 04 999 99</a>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-brand-green/10 flex items-center justify-center shrink-0">
                <Mail size={18} className="text-brand-green" />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] md:text-xs text-gray-500 uppercase font-bold">Email</span>
                <a href="mailto:madesign.architect3d@gmail.com" className="text-white hover:text-brand-green transition-colors break-all">madesign.architect3d@gmail.com</a>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-brand-green/10 flex items-center justify-center shrink-0">
                <MapPin size={18} className="text-brand-green" />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] md:text-xs text-gray-500 uppercase font-bold">Adresse</span>
                <span className="text-white">Sabotsy Namehana, Madagascar</span>
              </div>
            </li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto pt-10 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
        <p className="text-gray-500 text-[10px] md:text-xs">
          © {new Date().getFullYear()} MADAGASCAR DESIGNER. Tous droits réservés.
        </p>
        <div className="flex items-center gap-6 text-[10px] md:text-xs text-gray-500">
          <a href="#" className="hover:text-white transition-colors">Mentions Légales</a>
          <a href="#" className="hover:text-white transition-colors">Politique de Confidentialité</a>
          <a href="#" className="hover:text-white transition-colors">Cookies</a>
        </div>
      </div>
    </footer>
  );
}
