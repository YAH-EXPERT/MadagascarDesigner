import { motion } from 'motion/react';
import { Handshake, Building2, TrendingUp, ShieldCheck, ArrowRight, CheckCircle2, Mail, Phone, Globe } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SmartImage } from '../components/SmartImage';

const benefits = [
  {
    title: "Expertise Technique",
    description: "Accédez à notre bureau d'études pour vos projets complexes et bénéficiez de notre savoir-faire en modélisation 3D.",
    icon: Building2
  },
  {
    title: "Partenariat Durable",
    description: "Nous construisons des relations de confiance à long terme avec nos partenaires locaux et internationaux.",
    icon: Handshake
  },
  {
    title: "Optimisation de Projet",
    description: "Réduisez vos coûts et délais grâce à nos processus de conception et de suivi de chantier optimisés.",
    icon: TrendingUp
  },
  {
    title: "Sécurité & Fiabilité",
    description: "Tous nos projets respectent les normes de sécurité les plus strictes et sont couverts par nos assurances professionnelles.",
    icon: ShieldCheck
  }
];

export default function B2B() {
  return (
    <div className="pt-32 pb-24 px-6 bg-brand-light min-h-screen">
      <div className="max-w-7xl mx-auto">
        {/* Hero */}
        <div className="text-center mb-24" id="b2b-hero">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <span className="inline-block px-4 py-1.5 bg-brand-green/20 border border-brand-green/30 rounded-full text-brand-green text-xs font-bold tracking-widest uppercase mb-6">
              Collaboration Professionnelle
            </span>
            <h1 className="text-4xl md:text-7xl font-display font-bold text-brand-dark mb-8 leading-tight">
              Partenariats <span className="text-brand-green italic">Stratégiques</span>
            </h1>
            <p className="text-gray-600 max-w-3xl mx-auto text-xl leading-relaxed">
              MADAGASCAR DESIGNER collabore avec des entreprises, des investisseurs et des institutions pour réaliser des projets d'envergure à Madagascar.
            </p>
          </motion.div>
        </div>

        {/* Benefits Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-32">
          {benefits.map((benefit, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="bg-white p-10 rounded-[40px] border border-black/5 shadow-xl hover:shadow-2xl hover:shadow-brand-green/10 transition-all group"
            >
              <div className="w-16 h-16 bg-brand-light rounded-2xl flex items-center justify-center mb-8 group-hover:bg-brand-green transition-all">
                <benefit.icon size={32} className="text-brand-dark" />
              </div>
              <h3 className="text-xl font-display font-bold text-brand-dark mb-4">{benefit.title}</h3>
              <p className="text-gray-500 text-sm leading-relaxed">{benefit.description}</p>
            </motion.div>
          ))}
        </div>

        {/* Content Section */}
        <div className="flex flex-col lg:flex-row items-center gap-20 mb-32">
          <div className="w-full lg:w-1/2 relative overflow-hidden lg:overflow-visible">
            <div className="absolute -inset-4 bg-brand-green/10 rounded-[40px] rotate-3"></div>
            <div className="relative rounded-[40px] overflow-hidden shadow-2xl h-[500px]">
              <SmartImage 
                id="b2b-image"
                src="https://images.unsplash.com/photo-1503387837-b154d5074bd2?auto=format&fit=crop&q=80&w=1200"
                alt="B2B Meeting" 
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          <div className="w-full lg:w-1/2 space-y-8">
            <h2 className="text-3xl md:text-5xl font-display font-bold text-brand-dark leading-tight">
              Une expertise au service de votre <span className="text-brand-green">croissance</span>
            </h2>
            <p className="text-gray-600 text-lg leading-relaxed">
              Nous accompagnons les promoteurs immobiliers, les hôteliers et les entreprises industrielles dans le développement de leurs infrastructures. Notre connaissance du terrain malgache combinée à nos standards internationaux fait de nous le partenaire idéal.
            </p>
            <div className="space-y-4">
              {[
                "Études de faisabilité technique et financière",
                "Conception architecturale et urbanistique",
                "Modélisation 3D pour présentations investisseurs",
                "Suivi de chantier et maîtrise d'œuvre"
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-4 text-brand-dark font-bold">
                  <CheckCircle2 size={24} className="text-brand-green" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="bg-brand-dark rounded-[40px] p-12 md:p-20 text-white">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-5xl font-display font-bold mb-6">Devenons <span className="text-brand-green italic">Partenaires</span></h2>
              <p className="text-gray-400">Remplissez le formulaire ci-dessous et notre équipe B2B vous contactera sous 24h.</p>
            </div>
            <form className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Nom de l'entreprise</label>
                <div className="relative">
                  <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                  <input type="text" className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-6 focus:outline-none focus:border-brand-green transition-colors" placeholder="Ex: Invest Group" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Site Web (Optionnel)</label>
                <div className="relative">
                  <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                  <input type="url" className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-6 focus:outline-none focus:border-brand-green transition-colors" placeholder="https://www.exemple.com" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Email Professionnel</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                  <input type="email" className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-6 focus:outline-none focus:border-brand-green transition-colors" placeholder="contact@entreprise.com" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Téléphone</label>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                  <input type="tel" className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-6 focus:outline-none focus:border-brand-green transition-colors" placeholder="+261 34 00 000 00" />
                </div>
              </div>
              <div className="md:col-span-2 space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Votre Message</label>
                <textarea className="w-full bg-white/5 border border-white/10 rounded-2xl p-6 focus:outline-none focus:border-brand-green transition-colors h-40" placeholder="Décrivez votre projet de collaboration..."></textarea>
              </div>
              <div className="md:col-span-2 flex justify-center pt-8">
                <button className="bg-brand-green text-brand-dark px-12 py-5 rounded-full font-bold text-lg hover:bg-white transition-all flex items-center gap-3">
                  Envoyer ma demande <ArrowRight size={20} />
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
