import { useState } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { ArrowRight, CheckCircle2, Building2, Ruler, Palette, Map as MapIcon, TreePine, Home as HomeIcon, Phone, Mail, Play, Upload, FileText, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { db, auth, storage, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { usePresentation } from '../App';
import { SmartImage } from '../components/SmartImage';

const services = [
  {
    title: "Architecture clé en main",
    description: "De la conception à la remise des clés, nous gérons l'intégralité de votre projet.",
    icon: Building2,
    image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&q=80&w=800"
  },
  {
    title: "Modélisation 3D",
    description: "Visualisez votre projet avec un réalisme saisissant avant même le début des travaux.",
    icon: Palette,
    image: "https://images.unsplash.com/photo-1503387762-592dee58c460?auto=format&fit=crop&q=80&w=800"
  },
  {
    title: "Bureau d'études",
    description: "Expertise technique et plans de masse détaillés pour une structure irréprochable.",
    icon: Ruler,
    image: "https://images.unsplash.com/photo-1503387837-b154d5074bd2?auto=format&fit=crop&q=80&w=800"
  },
  {
    title: "Aménagement Urbain",
    description: "Conception d'espaces publics et privés harmonieux et fonctionnels.",
    icon: MapIcon,
    image: "https://images.unsplash.com/photo-1449156001437-3a1442737a31?auto=format&fit=crop&q=80&w=800"
  },
  {
    title: "Paysagisme",
    description: "Création de jardins et d'espaces verts d'exception en ville ou à la campagne.",
    icon: TreePine,
    image: "https://images.unsplash.com/photo-1558904541-efa8c1965f1e?auto=format&fit=crop&q=80&w=800"
  },
  {
    title: "Immobilier & Terrains",
    description: "Vente de terrains et de biens immobiliers sélectionnés pour leur potentiel.",
    icon: HomeIcon,
    image: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&q=80&w=800"
  }
];

export default function Home() {
  const { setIsPresentationActive } = usePresentation();
  const { scrollYProgress } = useScroll();
  const y1 = useTransform(scrollYProgress, [0, 1], [0, -200]);
  const y2 = useTransform(scrollYProgress, [0, 1], [0, 200]);

  return (
    <div className="w-full overflow-hidden">
      {/* Hero Section */}
      <section id="hero" className="relative h-screen flex items-center justify-center overflow-hidden bg-brand-dark">
        <motion.div 
          style={{ y: y1 }}
          className="absolute inset-0 z-0"
        >
          <SmartImage 
            id="hero-bg"
            src="https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&q=80&w=1920" 
            alt="Architecture Luxury" 
            className="w-full h-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-brand-dark/20 via-transparent to-brand-dark"></div>
        </motion.div>

        <div className="relative z-10 max-w-7xl mx-auto px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <span className="inline-block px-3 py-1 md:px-4 md:py-1.5 bg-brand-green/20 border border-brand-green/30 rounded-full text-brand-green text-[10px] md:text-sm font-bold tracking-widest uppercase mb-4 md:mb-6">
              Expertise Architecturale & Immobilière
            </span>
            <h1 className="text-4xl sm:text-5xl md:text-7xl lg:text-8xl font-display font-bold text-white mb-6 leading-tight">
              Votre rêve en <span className="text-brand-green italic">réalité</span>
            </h1>
            <p className="text-sm sm:text-base md:text-xl text-gray-300 max-w-2xl mx-auto mb-6 md:mb-10 leading-relaxed">
              MADAGASCAR DESIGNER transforme vos visions les plus ambitieuses en chefs-d'œuvre architecturaux durables et élégants.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 md:gap-4">
              <button 
                onClick={() => setIsPresentationActive(true)}
                className="w-full sm:w-auto bg-brand-green text-brand-dark px-6 py-3 md:px-10 md:py-4 rounded-full font-bold text-sm md:text-lg hover:bg-white transition-all flex items-center justify-center gap-2 group"
              >
                <Play size={16} className="md:w-5 md:h-5" fill="currentColor" />
                Présentation Immersive
              </button>
              <Link 
                to="/devis" 
                className="w-full sm:w-auto bg-white text-brand-dark px-6 py-3 md:px-10 md:py-4 rounded-full font-bold text-sm md:text-lg hover:bg-brand-green transition-all flex items-center justify-center gap-2 group"
              >
                Demander un devis
                <ArrowRight size={16} className="md:w-5 md:h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </motion.div>
        </div>

        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-white/40">
          <span className="text-xs uppercase tracking-widest font-bold">Découvrir</span>
          <motion.div 
            animate={{ y: [0, 10, 0] }} 
            transition={{ repeat: Infinity, duration: 2 }}
            className="w-px h-12 bg-gradient-to-b from-brand-green to-transparent"
          />
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="py-16 md:py-32 px-6 bg-white relative">
        <div className="max-w-7xl mx-auto">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12 md:mb-28"
          >
            <h2 className="text-brand-green font-bold tracking-widest uppercase text-[10px] md:text-sm mb-3 md:mb-4">Nos Services</h2>
            <p className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-display font-bold text-brand-dark mb-6">Une expertise complète pour vos projets</p>
            <div className="w-20 h-1.5 bg-brand-green mx-auto rounded-full"></div>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 md:p-12">
            {services.map((service, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -10 }}
                className="group relative bg-brand-light rounded-3xl overflow-hidden border border-black/5 hover:shadow-2xl hover:shadow-brand-green/10 transition-all duration-500"
              >
                <div className="h-64 overflow-hidden">
                  <SmartImage 
                    id={`service-${index}`}
                    src={service.image} 
                    alt={service.title} 
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                  />
                </div>
                <div className="p-6 md:p-8">
                  <div className="w-10 h-10 md:w-14 md:h-14 bg-brand-green rounded-2xl flex items-center justify-center mb-6 group-hover:rotate-6 transition-transform">
                    <service.icon size={16} className="md:w-7 md:h-7 text-brand-dark" />
                  </div>
                  <h3 className="text-xl md:text-2xl font-display font-bold mb-3 md:mb-4 text-brand-dark">{service.title}</h3>
                  <p className="text-sm md:text-base text-gray-600 mb-4 md:mb-6 leading-relaxed">{service.description}</p>
                  <Link 
                    to="/services" 
                    className="flex items-center gap-2 text-brand-green font-bold group-hover:gap-3 md:gap-4 transition-all"
                  >
                    En savoir plus <ArrowRight size={16} className="md:w-[18px] md:h-[18px]" />
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section id="cta" className="py-16 md:py-32 px-6 bg-brand-dark relative overflow-hidden">
        <motion.div 
          style={{ x: y2 }}
          className="absolute top-0 right-0 w-1/2 h-full bg-brand-green/5 skew-x-12 translate-x-1/4"
        />
        <div className="max-w-7xl mx-auto relative z-10 flex flex-col lg:flex-row items-center justify-between gap-12 md:p-12 md:gap-24">
          <motion.div 
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="max-w-2xl"
          >
            <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-7xl font-display font-bold text-white mb-6 md:mb-10 leading-tight">
              Prêt à lancer votre <span className="text-brand-green">projet d'exception</span> ?
            </h2>
            <div className="space-y-6 mb-8 md:mb-12">
              {[
                "Accompagnement personnalisé de A à Z",
                "Rendus 3D photoréalistes inclus",
                "Respect des délais et des budgets",
                "Expertise locale et internationale"
              ].map((item, i) => (
                <motion.div 
                  key={i} 
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="flex items-center gap-3 md:gap-4 text-gray-300 text-sm md:text-lg"
                >
                  <CheckCircle2 className="text-brand-green md:w-6 md:h-6" size={16} />
                  <span>{item}</span>
                </motion.div>
              ))}
            </div>
            <Link 
              to="/devis" 
              className="inline-flex items-center gap-3 bg-brand-green text-brand-dark px-8 py-4 md:px-12 md:py-5 rounded-full font-bold text-sm md:text-lg hover:bg-white transition-all"
            >
              Obtenir un devis gratuit <ArrowRight size={16} className="md:w-5 md:h-5" />
            </Link>
          </motion.div>
          <div className="relative mt-12 lg:mt-0">
            <motion.div 
              initial={{ opacity: 0, scale: 0.8, rotate: 0 }}
              whileInView={{ opacity: 1, scale: 1, rotate: 3 }}
              viewport={{ once: true }}
              className="w-72 h-72 md:w-96 md:h-96 rounded-3xl overflow-hidden shadow-2xl"
            >
              <SmartImage 
                id="cta-main"
                src="https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&q=80&w=800" 
                alt="Architecture Detail" 
                className="w-full h-full object-cover"
              />
            </motion.div>
            <motion.div 
              initial={{ opacity: 0, scale: 0.8, rotate: 0 }}
              whileInView={{ opacity: 1, scale: 1, rotate: -6 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="absolute -bottom-6 -left-6 w-48 h-48 md:w-64 md:h-64 rounded-3xl overflow-hidden shadow-2xl border-4 border-brand-dark"
            >
              <SmartImage 
                id="cta-sub"
                src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&q=80&w=800" 
                alt="Interior Design" 
                className="w-full h-full object-cover"
              />
            </motion.div>
          </div>
        </div>
      </section>
      
      {/* Contact Section */}
      <section id="contact" className="py-16 md:py-32 px-6 bg-brand-light">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 md:p-12 md:gap-24 items-center">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="text-brand-green font-bold tracking-widest uppercase text-[10px] md:text-sm mb-4 md:mb-6">Contactez-nous</h2>
              <p className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-display font-bold text-brand-dark mb-6 md:mb-10">Parlons de votre <span className="text-brand-green">futur projet</span></p>
              <p className="text-gray-600 text-sm md:text-lg mb-8 md:mb-8 md:mb-12 leading-relaxed">
                Notre équipe d'experts est à votre écoute pour transformer vos idées en réalité. Que ce soit pour une villa, un aménagement urbain ou un conseil immobilier, nous sommes là pour vous.
              </p>
              <div className="space-y-8">
                <div className="flex items-center gap-4 md:gap-6">
                  <div className="w-12 h-12 md:w-16 md:h-16 bg-white rounded-2xl shadow-lg flex items-center justify-center text-brand-green">
                    <Phone size={16} className="md:w-7 md:h-7" />
                  </div>
                  <div>
                    <span className="block text-[10px] md:text-xs font-bold uppercase text-gray-400 mb-1">Téléphone</span>
                    <span className="font-bold text-brand-dark text-sm md:text-lg">+261 34 04 999 99</span>
                  </div>
                </div>
                <div className="flex items-center gap-4 md:gap-6">
                  <div className="w-12 h-12 md:w-16 md:h-16 bg-white rounded-2xl shadow-lg flex items-center justify-center text-brand-green">
                    <Mail size={16} className="md:w-7 md:h-7" />
                  </div>
                  <div>
                    <span className="block text-[10px] md:text-xs font-bold uppercase text-gray-400 mb-1">Email</span>
                    <span className="font-bold text-brand-dark text-sm md:text-lg">madesign.architect3d@gmail.com</span>
                  </div>
                </div>
              </div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="bg-white p-6 md:p-8 md:p-8 md:p-12 rounded-[40px] shadow-2xl border border-black/5"
            >
              <ContactForm />
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
}

function ContactForm() {
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');
    const path = 'leads';
    try {
      let attachmentUrl = '';
      if (file) {
        const fileRef = ref(storage, `attachments/${Date.now()}_${file.name}`);
        const uploadResult = await uploadBytes(fileRef, file);
        attachmentUrl = await getDownloadURL(uploadResult.ref);
      }

      await addDoc(collection(db, path), {
        ...formData,
        userId: auth.currentUser?.uid || null,
        attachmentUrl,
        status: 'new',
        createdAt: serverTimestamp()
      });
      setStatus('success');
      setFormData({ name: '', email: '', message: '' });
      setFile(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
      setStatus('error');
    }
  };

  if (status === 'success') {
    return (
      <div className="text-center py-12">
        <div className="w-20 h-20 bg-brand-green/20 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle2 size={40} className="text-brand-green" />
        </div>
        <h3 className="text-2xl font-display font-bold text-brand-dark mb-2">Message envoyé !</h3>
        <p className="text-gray-500 mb-8">Nous vous recontacterons dans les plus brefs délais.</p>
        <button onClick={() => setStatus('idle')} className="text-brand-green font-bold hover:underline">Envoyer un autre message</button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <label className="text-xs font-bold uppercase tracking-widest text-gray-400">Nom complet</label>
        <input 
          required
          type="text" 
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          className="w-full bg-brand-light border border-black/5 rounded-2xl p-4 focus:outline-none focus:ring-2 focus:ring-brand-green/50 transition-all" 
          placeholder="Jean Dupont"
        />
      </div>
      <div className="space-y-2">
        <label className="text-xs font-bold uppercase tracking-widest text-gray-400">Email</label>
        <input 
          required
          type="email" 
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          className="w-full bg-brand-light border border-black/5 rounded-2xl p-4 focus:outline-none focus:ring-2 focus:ring-brand-green/50 transition-all" 
          placeholder="jean@example.com"
        />
      </div>
      <div className="space-y-2">
        <label className="text-xs font-bold uppercase tracking-widest text-gray-400">Message</label>
        <textarea 
          required
          value={formData.message}
          onChange={(e) => setFormData({ ...formData, message: e.target.value })}
          className="w-full bg-brand-light border border-black/5 rounded-2xl p-4 focus:outline-none focus:ring-2 focus:ring-brand-green/50 transition-all h-32" 
          placeholder="Comment pouvons-nous vous aider ?"
        ></textarea>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-bold uppercase tracking-widest text-gray-400">Pièce jointe (Croquis ou Inspiration)</label>
        <div className="relative">
          {!file ? (
            <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-200 rounded-2xl hover:border-brand-green/50 hover:bg-brand-green/5 transition-all cursor-pointer">
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <Upload className="w-8 h-8 text-gray-400 mb-2" />
                <p className="text-xs text-gray-500">Cliquez ou glissez-déposez un fichier</p>
                <p className="text-[10px] text-gray-400 mt-1">PNG, JPG, PDF (max. 5MB)</p>
              </div>
              <input 
                type="file" 
                className="hidden" 
                accept="image/*,.pdf"
                onChange={(e) => {
                  const selectedFile = e.target.files?.[0];
                  if (selectedFile) {
                    if (selectedFile.size > 5 * 1024 * 1024) {
                      alert("Le fichier est trop volumineux (max 5MB)");
                      return;
                    }
                    setFile(selectedFile);
                  }
                }}
              />
            </label>
          ) : (
            <div className="flex items-center justify-between p-4 bg-brand-green/5 border border-brand-green/20 rounded-2xl">
              <div className="flex items-center gap-3">
                <FileText className="text-brand-green" size={24} />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-brand-dark truncate">{file.name}</p>
                  <p className="text-[10px] text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setFile(null)}
                className="p-2 hover:bg-brand-green/10 rounded-full text-gray-400 hover:text-red-500 transition-all"
              >
                <X size={16} />
              </button>
            </div>
          )}
        </div>
      </div>

      <button 
        type="submit" 
        disabled={status === 'loading'}
        className="w-full bg-brand-dark text-white py-5 rounded-full font-bold text-sm md:text-lg hover:bg-brand-green hover:text-brand-dark transition-all flex items-center justify-center gap-3 disabled:opacity-50"
      >
        {status === 'loading' ? "Envoi en cours..." : "Envoyer le message"} <ArrowRight size={16} className="md:w-5 md:h-5" />
      </button>
    </form>
  );
}

