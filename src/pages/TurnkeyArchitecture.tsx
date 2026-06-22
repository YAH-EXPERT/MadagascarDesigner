import { motion } from 'motion/react';
import { Building2, CheckCircle2, ArrowRight, Ruler, Palette, ShieldCheck, Clock, HardHat, FileText, Map as MapIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import { SmartImage } from '../components/SmartImage';

const features = [
  {
    title: "Conception Architecturale",
    description: "Plans détaillés, coupes et façades réalisés par nos architectes experts.",
    icon: Ruler
  },
  {
    title: "Modélisation 3D Immersive",
    description: "Visualisation réaliste de votre projet avant le début des travaux.",
    icon: Palette
  },
  {
    title: "Gestion Administrative",
    description: "Prise en charge complète des permis de construire et autorisations.",
    icon: FileText
  },
  {
    title: "Suivi de Chantier",
    description: "Coordination rigoureuse de tous les corps d'état sur le terrain.",
    icon: HardHat
  },
  {
    title: "Garantie Décennale",
    description: "Une tranquillité d'esprit totale pour la pérennité de votre ouvrage.",
    icon: ShieldCheck
  },
  {
    title: "Respect des Délais",
    description: "Un planning précis et respecté pour une livraison sans stress.",
    icon: Clock
  }
];

const steps = [
  {
    number: "01",
    title: "Étude & Conseil",
    description: "Analyse de vos besoins, du terrain et définition du budget prévisionnel."
  },
  {
    number: "02",
    title: "Avant-projet",
    description: "Esquisses, plans de masse et premières modélisations 3D."
  },
  {
    number: "03",
    title: "Dossier Technique",
    description: "Plans d'exécution détaillés et choix des matériaux nobles."
  },
  {
    number: "04",
    title: "Construction",
    description: "Réalisation des travaux avec un suivi hebdomadaire rigoureux."
  },
  {
    number: "05",
    title: "Livraison",
    description: "Remise des clés et dossier complet de fin de chantier."
  }
];

export default function TurnkeyArchitecture() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => {
      if (video.currentTime >= 25) {
        video.currentTime = 0;
        video.play().catch(e => console.error("Video play failed", e));
      }
    };

    video.addEventListener('timeupdate', handleTimeUpdate);
    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate);
    };
  }, []);

  return (
    <div className="w-full bg-white">
      {/* Hero Section */}
      <section className="relative h-[70vh] flex items-center justify-center overflow-hidden bg-brand-dark">
        <div className="absolute inset-0 z-0">
          <video
            ref={videoRef}
            src="https://v1.pinimg.com/videos/iht/expMp4/7f/21/60/7f21601f1213a8305e6217ab4f50e84e_720w.mp4"
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-brand-dark/40 via-transparent to-brand-dark"></div>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <span className="inline-block px-4 py-1.5 bg-brand-green/20 border border-brand-green/30 rounded-full text-brand-green text-sm font-bold tracking-widest uppercase mb-6">
              Service Premium
            </span>
            <h1 className="text-4xl md:text-7xl font-display font-bold text-white mb-6 leading-tight">
              Architecture <span className="text-brand-green italic">Clé en Main</span>
            </h1>
            <p className="text-xl text-gray-300 max-w-3xl mx-auto leading-relaxed">
              De la première esquisse à la remise finale des clés, nous orchestrons chaque détail de votre projet d'exception.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Value Proposition */}
      <section className="py-24 px-6 bg-brand-light">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="text-brand-green font-bold tracking-widest uppercase text-sm mb-4">Notre Engagement</h2>
              <h3 className="text-3xl md:text-5xl font-display font-bold text-brand-dark mb-8">
                Une sérénité totale pour votre <span className="text-brand-green">investissement</span>
              </h3>
              <p className="text-gray-600 text-lg mb-8 leading-relaxed">
                Le service "Clé en main" de MADAGASCAR DESIGNER est conçu pour les clients exigeants qui souhaitent un résultat irréprochable sans les contraintes de la gestion de chantier. Nous devenons votre interlocuteur unique, garant de la qualité, du budget et des délais.
              </p>
              <div className="space-y-4">
                {[
                  "Interlocuteur unique dédié",
                  "Transparence budgétaire totale",
                  "Matériaux de haute qualité",
                  "Respect strict des normes internationales"
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-3 text-brand-dark font-medium">
                    <CheckCircle2 className="text-brand-green" size={20} />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="relative"
            >
              <div className="aspect-square rounded-[40px] overflow-hidden shadow-2xl">
                <SmartImage 
                  id="turnkey-detail"
                  src="https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&q=80&w=1000" 
                  alt="Architecture Detail" 
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="absolute -bottom-10 -right-10 bg-brand-green p-8 rounded-3xl shadow-xl hidden md:block">
                <Building2 size={48} className="text-brand-dark" />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-24 px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-20">
            <h2 className="text-brand-green font-bold tracking-widest uppercase text-sm mb-4">Expertise</h2>
            <h3 className="text-3xl md:text-5xl font-display font-bold text-brand-dark">Ce que nous incluons</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="p-8 bg-brand-light rounded-3xl border border-black/5 hover:border-brand-green/30 transition-all group"
              >
                <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center mb-6 shadow-sm group-hover:bg-brand-green transition-colors">
                  <feature.icon size={24} className="text-brand-green group-hover:text-brand-dark" />
                </div>
                <h4 className="text-xl font-display font-bold mb-3 text-brand-dark">{feature.title}</h4>
                <p className="text-gray-600 leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Process Steps */}
      <section className="py-24 px-6 bg-brand-dark text-white overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
          <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-brand-green to-transparent"></div>
          <div className="absolute bottom-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-brand-green to-transparent"></div>
        </div>
        
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center mb-20">
            <h2 className="text-brand-green font-bold tracking-widest uppercase text-sm mb-4">Le Processus</h2>
            <h3 className="text-3xl md:text-5xl font-display font-bold">Votre projet étape par étape</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
            {steps.map((step, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="relative"
              >
                <div className="text-6xl font-display font-bold text-brand-green/20 mb-4">{step.number}</div>
                <h4 className="text-xl font-bold mb-3 text-brand-green">{step.title}</h4>
                <p className="text-gray-400 text-sm leading-relaxed">{step.description}</p>
                {index < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-8 -right-4 w-8 h-px bg-brand-green/30"></div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 bg-brand-green">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-5xl font-display font-bold text-brand-dark mb-8">
            Prêt à construire votre <span className="italic">chef-d'œuvre</span> ?
          </h2>
          <p className="text-brand-dark/80 text-lg mb-12 max-w-2xl mx-auto">
            Contactez-nous aujourd'hui pour une première consultation gratuite et découvrez comment nous pouvons donner vie à votre vision.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link 
              to="/devis" 
              className="w-full sm:w-auto bg-brand-dark text-white px-10 py-4 rounded-full font-bold text-lg hover:bg-white hover:text-brand-dark transition-all flex items-center justify-center gap-2"
            >
              Démarrer mon projet <ArrowRight size={20} />
            </Link>
            <Link 
              to="/portfolio" 
              className="w-full sm:w-auto bg-white/20 text-brand-dark px-10 py-4 rounded-full font-bold text-lg hover:bg-white/40 transition-all border border-brand-dark/10"
            >
              Voir nos réalisations
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
