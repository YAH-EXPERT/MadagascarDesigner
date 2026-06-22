import { motion } from 'motion/react';
import { Building2, Palette, Ruler, Map as MapIcon, TreePine, Home as HomeIcon, CheckCircle2, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { SmartImage } from '../components/SmartImage';

const services = [
  {
    id: 'architecture',
    title: "Architecture clé en main",
    description: "Nous prenons en charge votre projet de la première esquisse à la remise des clés. Notre approche intégrée garantit une cohérence esthétique et technique irréprochable.",
    icon: Building2,
    image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&q=80&w=1200",
    benefits: ["Gestion de projet complète", "Respect des normes internationales", "Optimisation des coûts", "Design exclusif"]
  },
  {
    id: '3d',
    title: "Modélisation 3D Photoréaliste",
    description: "Plongez dans votre futur espace grâce à nos rendus 3D ultra-réalistes. Une étape cruciale pour valider vos choix de matériaux, d'éclairage et d'aménagement.",
    icon: Palette,
    image: "https://v1-c.pinimg.com/videos/iht/expMp4/8a/03/c9/8a03c9afc19ab1fc8acb67c55c149e6d_720w.mp4",
    benefits: ["Immersion totale", "Validation des matériaux", "Aide à la décision", "Visuels marketing premium"]
  },
  {
    id: 'etudes',
    title: "Bureau d'études techniques",
    description: "Nos ingénieurs et techniciens réalisent les calculs de structure, les plans d'exécution et les études de faisabilité pour garantir la pérennité de vos ouvrages.",
    icon: Ruler,
    image: "https://images.unsplash.com/photo-1503387837-b154d5074bd2?auto=format&fit=crop&q=80&w=1200",
    benefits: ["Calculs de structure précis", "Plans d'exécution détaillés", "Expertise technique", "Sécurité garantie"]
  },
  {
    id: 'urbain',
    title: "Aménagement Urbain & Territorial",
    description: "Nous concevons des espaces de vie à grande échelle, intégrant les enjeux sociaux, environnementaux et économiques pour des villes plus durables.",
    icon: MapIcon,
    image: "https://images.unsplash.com/photo-1700689807667-82630348b301?auto=format&fit=crop&q=80&w=1200",
    benefits: ["Vision globale", "Cohérence territoriale", "Développement durable", "Espaces fonctionnels"]
  },
  {
    id: 'paysage',
    title: "Paysagisme & Espaces Verts",
    description: "Que ce soit pour un jardin privé ou un parc public, nous créons des environnements naturels qui subliment l'architecture environnante.",
    icon: TreePine,
    image: "https://i.pinimg.com/736x/30/53/ba/3053baeae6158ce7407ea349b937eb02.jpg",
    benefits: ["Design végétal sur mesure", "Harmonie avec le bâti", "Biodiversité favorisée", "Entretien optimisé"]
  },
  {
    id: 'immobilier',
    title: "Immobilier & Vente de Terrains",
    description: "Nous sélectionnons pour vous les meilleurs emplacements à Madagascar, avec une expertise juridique et technique pour sécuriser votre investissement.",
    icon: HomeIcon,
    image: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&q=80&w=1200",
    benefits: ["Sélection premium", "Sécurité juridique", "Potentiel de plus-value", "Conseil en investissement"]
  }
];

export default function Services() {
  return (
    <div className="pt-32 pb-24 px-6 bg-brand-light">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-20" id="services-hero">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="text-4xl md:text-6xl font-display font-bold text-brand-dark mb-6">Nos <span className="text-brand-green">Expertises</span></h1>
            <p className="text-gray-600 max-w-2xl mx-auto text-lg">Découvrez comment MADAGASCAR DESIGNER accompagne vos projets les plus ambitieux avec excellence et innovation.</p>
          </motion.div>
        </div>

        <div className="space-y-32">
          {services.map((service, index) => (
            <motion.div
              key={service.id}
              id={service.id}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              className={cn(
                "flex flex-col lg:flex-row items-center gap-12 lg:gap-24",
                index % 2 === 1 ? "lg:flex-row-reverse" : ""
              )}
            >
              {/* Image Side */}
              <div className="w-full lg:w-1/2 relative group overflow-hidden lg:overflow-visible">
                <div className="absolute -inset-3 bg-brand-green/10 rounded-[40px] -rotate-2 group-hover:rotate-0 transition-transform duration-500"></div>
                <div className="relative h-[400px] md:h-[500px] rounded-[40px] overflow-hidden shadow-2xl">
                  {service.image.endsWith('.mp4') ? (
                    <video
                      src={service.image}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    />
                  ) : (
                    <SmartImage 
                      id={`service-page-${service.id}`}
                      src={service.image} 
                      alt={service.title} 
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-dark/60 via-transparent to-transparent"></div>
                  <div className="absolute bottom-8 left-8">
                    <div className="w-16 h-16 bg-brand-green rounded-2xl flex items-center justify-center shadow-xl">
                      <service.icon size={32} className="text-brand-dark" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Content Side */}
              <div className="w-full lg:w-1/2 space-y-8">
                <h2 className="text-3xl md:text-4xl font-display font-bold text-brand-dark leading-tight">
                  {service.title}
                </h2>
                <p className="text-gray-600 text-lg leading-relaxed">
                  {service.description}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {service.benefits.map((benefit, i) => (
                    <div key={i} className="flex items-center gap-3 text-brand-dark font-medium">
                      <div className="w-6 h-6 rounded-full bg-brand-green/20 flex items-center justify-center shrink-0">
                        <CheckCircle2 size={14} className="text-brand-green" />
                      </div>
                      <span className="text-sm">{benefit}</span>
                    </div>
                  ))}
                </div>
                <div className="pt-4 flex flex-wrap gap-4">
                  <Link 
                    to="/devis" 
                    className="inline-flex items-center gap-3 bg-brand-dark text-white px-8 py-4 rounded-full font-bold hover:bg-brand-green hover:text-brand-dark transition-all group"
                  >
                    Demander un devis <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                  </Link>
                  {service.id === 'architecture' && (
                    <Link 
                      to="/architecture-cle-en-main" 
                      className="inline-flex items-center gap-3 bg-white text-brand-dark border border-brand-dark/10 px-8 py-4 rounded-full font-bold hover:bg-brand-light transition-all group"
                    >
                      Voir les détails <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                    </Link>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

function cn(...inputs: any[]) {
  return twMerge(clsx(inputs));
}
