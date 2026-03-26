import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MapPin, Ruler, DollarSign, Search, Filter, Home as HomeIcon, Map as MapIcon, ArrowRight, Phone, Mail, CheckCircle2 } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const properties = [
  {
    id: 1,
    title: "Terrain Panoramique",
    type: "terrain",
    location: "Ambohibao",
    price: 450000000,
    surface: 1200,
    image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&q=80&w=800",
    features: ["Vue imprenable", "Accès facile", "Titre foncier", "Eau & Électricité"]
  },
  {
    id: 2,
    title: "Villa Contemporaine",
    type: "maison",
    location: "Ivato",
    price: 1200000000,
    surface: 450,
    image: "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&q=80&w=800",
    features: ["Piscine à débordement", "Domotique", "Sécurité 24/7", "Jardin paysagé"]
  },
  {
    id: 3,
    title: "Terrain Industriel",
    type: "terrain",
    location: "Ankorondrano",
    price: 2500000000,
    surface: 5000,
    image: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&q=80&w=800",
    features: ["Zone stratégique", "Grande surface", "Viabilisé", "Proche port"]
  },
  {
    id: 4,
    title: "Résidence de Luxe",
    type: "maison",
    location: "Nosy Be",
    price: 3500000000,
    surface: 800,
    image: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&q=80&w=800",
    features: ["Accès plage", "Spa privé", "Héliport", "Design exclusif"]
  },
  {
    id: 5,
    title: "Terrain Résidentiel",
    type: "terrain",
    location: "Sabotsy Namehana",
    price: 150000000,
    surface: 600,
    image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&q=80&w=800",
    features: ["Quartier calme", "Prêt à bâtir", "Clôturé", "Proche commerces"]
  },
  {
    id: 6,
    title: "Maison de Charme",
    type: "maison",
    location: "Antsirabe",
    price: 550000000,
    surface: 300,
    image: "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&q=80&w=800",
    features: ["Style colonial", "Grand jardin", "Cheminée", "Rénové"]
  }
];

export default function RealEstate() {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const filteredProperties = properties.filter(p => {
    const matchesFilter = filter === 'all' || p.type === filter;
    const matchesSearch = p.title.toLowerCase().includes(search.toLowerCase()) || 
                         p.location.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="pt-32 pb-24 px-6 bg-brand-light">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16" id="real-estate-hero">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="text-4xl md:text-6xl font-display font-bold text-brand-dark mb-6">Plateforme <span className="text-brand-green">Immobilière</span></h1>
            <p className="text-gray-600 max-w-2xl mx-auto text-lg">Trouvez le terrain ou la propriété de vos rêves parmi notre sélection exclusive à Madagascar.</p>
          </motion.div>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col lg:flex-row items-center gap-6 mb-16">
          <div className="relative flex-grow w-full">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input 
              type="text" 
              placeholder="Rechercher par ville ou nom..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-white border border-black/5 rounded-full py-5 pl-16 pr-8 text-brand-dark font-medium shadow-xl shadow-black/5 focus:outline-none focus:ring-2 focus:ring-brand-green/50 transition-all"
            />
          </div>
          <div className="flex items-center gap-3 w-full lg:w-auto">
            <button
              onClick={() => setFilter('all')}
              className={cn(
                "flex-1 lg:flex-none px-8 py-5 rounded-full font-bold text-sm transition-all flex items-center justify-center gap-2",
                filter === 'all' ? "bg-brand-dark text-white shadow-xl" : "bg-white text-gray-500 hover:bg-brand-green/10 hover:text-brand-green"
              )}
            >
              <Filter size={18} /> Tous
            </button>
            <button
              onClick={() => setFilter('maison')}
              className={cn(
                "flex-1 lg:flex-none px-8 py-5 rounded-full font-bold text-sm transition-all flex items-center justify-center gap-2",
                filter === 'maison' ? "bg-brand-dark text-white shadow-xl" : "bg-white text-gray-500 hover:bg-brand-green/10 hover:text-brand-green"
              )}
            >
              <HomeIcon size={18} /> Maisons
            </button>
            <button
              onClick={() => setFilter('terrain')}
              className={cn(
                "flex-1 lg:flex-none px-8 py-5 rounded-full font-bold text-sm transition-all flex items-center justify-center gap-2",
                filter === 'terrain' ? "bg-brand-dark text-white shadow-xl" : "bg-white text-gray-500 hover:bg-brand-green/10 hover:text-brand-green"
              )}
            >
              <MapIcon size={18} /> Terrains
            </button>
          </div>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <AnimatePresence mode="popLayout">
            {filteredProperties.map((property) => (
              <motion.div
                key={property.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="group bg-white rounded-[40px] overflow-hidden shadow-2xl border border-black/5 flex flex-col"
              >
                <div className="relative h-72 overflow-hidden">
                  <img 
                    src={property.image} 
                    alt={property.title} 
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute top-6 left-6">
                    <span className="px-5 py-2 bg-brand-dark/80 backdrop-blur-md text-brand-green rounded-full text-[10px] font-bold uppercase tracking-widest">
                      {property.type === 'maison' ? 'Propriété' : 'Terrain'}
                    </span>
                  </div>
                  <div className="absolute bottom-6 right-6">
                    <div className="bg-brand-green text-brand-dark px-5 py-2 rounded-full font-bold text-sm shadow-xl">
                      {property.price.toLocaleString()} Ar
                    </div>
                  </div>
                </div>

                <div className="p-8 flex-grow flex flex-col">
                  <div className="flex items-center gap-2 text-gray-400 text-xs font-bold uppercase tracking-widest mb-4">
                    <MapPin size={14} className="text-brand-green" />
                    {property.location}, Madagascar
                  </div>
                  <h3 className="text-xl md:text-2xl font-display font-bold text-brand-dark mb-6 group-hover:text-brand-green transition-colors">
                    {property.title}
                  </h3>
                  
                  <div className="grid grid-cols-2 gap-4 mb-8">
                    <div className="flex items-center gap-3 text-gray-600">
                      <div className="w-10 h-10 rounded-xl bg-brand-light flex items-center justify-center">
                        <Ruler size={18} className="text-brand-dark" />
                      </div>
                      <div>
                        <span className="block text-[10px] font-bold uppercase text-gray-400">Surface</span>
                        <span className="text-sm font-bold text-brand-dark">{property.surface} m²</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-gray-600">
                      <div className="w-10 h-10 rounded-xl bg-brand-light flex items-center justify-center">
                        <DollarSign size={18} className="text-brand-dark" />
                      </div>
                      <div>
                        <span className="block text-[10px] font-bold uppercase text-gray-400">Prix/m²</span>
                        <span className="text-sm font-bold text-brand-dark">{Math.round(property.price / property.surface).toLocaleString()} Ar</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 mb-8">
                    {property.features.map((feature, i) => (
                      <div key={i} className="flex items-center gap-2 text-sm text-gray-500">
                        <CheckCircle2 size={14} className="text-brand-green" />
                        {feature}
                      </div>
                    ))}
                  </div>

                  <div className="mt-auto flex items-center gap-3">
                    <button className="flex-1 bg-brand-dark text-white py-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-brand-green hover:text-brand-dark transition-all">
                      <Phone size={18} /> Contacter
                    </button>
                    <button className="w-14 h-14 bg-brand-light text-brand-dark rounded-2xl flex items-center justify-center hover:bg-brand-green transition-all">
                      <Mail size={20} />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* No Results */}
        {filteredProperties.length === 0 && (
          <div className="text-center py-24">
            <div className="w-20 h-20 bg-brand-light rounded-full flex items-center justify-center mx-auto mb-6">
              <Search size={32} className="text-gray-300" />
            </div>
            <h3 className="text-xl md:text-2xl font-display font-bold text-brand-dark mb-2">Aucun résultat trouvé</h3>
            <p className="text-gray-500">Essayez de modifier vos filtres ou votre recherche.</p>
          </div>
        )}

        {/* Footer CTA */}
        <div className="mt-24 bg-brand-dark rounded-[40px] p-12 md:p-20 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-1/3 h-full bg-brand-green/10 skew-x-12 translate-x-1/4"></div>
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-12">
            <div className="max-w-xl">
              <h2 className="text-4xl md:text-5xl font-display font-bold text-white mb-6 leading-tight">
                Vous vendez un <span className="text-brand-green">terrain</span> ou un <span className="text-brand-green">bien</span> ?
              </h2>
              <p className="text-gray-400 text-lg mb-8">
                Confiez-nous la vente de votre propriété. Nous mettons à votre disposition notre expertise et notre réseau pour une transaction rapide et sécurisée.
              </p>
              <button className="bg-brand-green text-brand-dark px-10 py-4 rounded-full font-bold text-lg hover:bg-white transition-all flex items-center gap-2">
                Vendre mon bien <ArrowRight size={20} />
              </button>
            </div>
            <div className="w-full md:w-1/3 aspect-square rounded-3xl overflow-hidden shadow-2xl rotate-3">
              <img 
                src="https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&q=80&w=800" 
                alt="Real Estate Agent" 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
