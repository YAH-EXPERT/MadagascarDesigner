import { Mail, Phone, MapPin, Facebook, Instagram, Linkedin, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePresentation } from '../App';

export default function Footer() {
  const { isPresentationActive } = usePresentation();
  if (isPresentationActive) return null;

  return (
    <footer className="bg-brand-dark text-white pt-20 pb-10 px-6">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
        {/* Brand Info */}
        <div className="space-y-6">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-10 h-10 bg-brand-green rounded-lg flex items-center justify-center">
              <span className="text-brand-dark font-bold text-xl">M</span>
            </div>
            <div className="flex flex-col">
              <span className="font-display font-bold text-base md:text-lg leading-none text-white">
                MADAGASCAR DESIGNER
              </span>
              <span className="text-brand-green text-[10px] md:text-xs font-medium tracking-widest uppercase">VOTRE RÊVE EN RÉALITÉ</span>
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
            {['Accueil', 'Services', 'Portfolio', 'Immobilier', 'Devis', 'Contact'].map((item) => (
              <li key={item}>
                <Link 
                  to={item === 'Accueil' ? '/' : `/${item.toLowerCase()}`} 
                  className="text-gray-400 hover:text-brand-green transition-colors flex items-center gap-2 group"
                >
                  <ArrowRight size={14} className="opacity-0 group-hover:opacity-100 -ml-4 group-hover:ml-0 transition-all" />
                  {item}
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
