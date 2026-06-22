import { useState, useEffect, useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { ArrowRight, CheckCircle2, Building2, Ruler, Palette, Map as MapIcon, TreePine, Home as HomeIcon, Phone, Mail, Play, Upload, FileText, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { db, auth, storage, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc, serverTimestamp, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { turboCompressImage, turboUploadFile } from '../utils/turboUpload';
import { usePresentation } from '../App';
import { SmartImage } from '../components/SmartImage';
import { ImageSlideshow } from '../components/ImageSlideshow';
import { AnimatedSection } from '../components/AnimatedSection';

const services = [
  {
    title: "Architecture clé en main",
    description: "De la conception à la remise des clés, nous gérons l'intégralité de votre projet.",
    icon: Building2,
    images: [
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&q=80&w=800",
      "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&q=80&w=800",
      "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&q=80&w=800",
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&q=80&w=800"
    ],
    link: "/architecture-cle-en-main"
  },
  {
    title: "Modélisation 3D",
    description: "Visualisez votre projet avec un réalisme saisissant avant même le début des travaux.",
    icon: Palette,
    images: [
      "https://v1-c.pinimg.com/videos/iht/expMp4/8a/03/c9/8a03c9afc19ab1fc8acb67c55c149e6d_720w.mp4"
    ],
    link: "/services"
  },
  {
    title: "Bureau d'études",
    description: "Expertise technique et plans de masse détaillés pour une structure irréprochable.",
    icon: Ruler,
    images: [
      "https://images.unsplash.com/photo-1603901622056-0a5bee231395?auto=format&fit=crop&q=80&w=800",
      "https://images.unsplash.com/photo-1735795798441-89cb505e1970?auto=format&fit=crop&q=80&w=800",
      "https://www.lionaconstructions.com.au/wp-content/uploads/2026/05/ben-iwara-v-195QphDhk-unsplash-2.jpg",
      "https://images.unsplash.com/photo-1563166423-482a8c14b2d6?auto=format&fit=crop&q=80&w=800",
      "https://images.unsplash.com/photo-1621511075938-f03482369feb?auto=format&fit=crop&q=80&w=800"
    ],
    link: "/services"
  },
  {
    title: "Aménagement Urbain",
    description: "Conception d'espaces publics et privés harmonieux et fonctionnels.",
    icon: MapIcon,
    images: [
      "https://images.unsplash.com/photo-1700689807667-82630348b301?auto=format&fit=crop&q=80&w=800",
      "https://images.unsplash.com/photo-1617850687395-620757feb1f3?auto=format&fit=crop&q=80&w=800",
      "https://images.unsplash.com/photo-1686663048931-6df69f577a2f?auto=format&fit=crop&q=80&w=800",
      "https://images.unsplash.com/photo-1734079692087-91bac04efcd1?auto=format&fit=crop&q=80&w=800",
      "https://images.unsplash.com/photo-1649669976302-a032eb8a8144?auto=format&fit=crop&q=80&w=800",
      "https://images.unsplash.com/photo-1609194059381-8f6d1d489e97?auto=format&fit=crop&q=80&w=800",
      "https://images.unsplash.com/photo-1553194588-ecc5e217ebf0?auto=format&fit=crop&q=80&w=800"
    ],
    link: "/services"
  },
  {
    title: "Paysagisme",
    description: "Création de jardins et d'espaces verts d'exception en ville ou à la campagne.",
    icon: TreePine,
    images: [
      "https://i.pinimg.com/736x/30/53/ba/3053baeae6158ce7407ea349b937eb02.jpg",
      "https://i.pinimg.com/736x/93/9b/6d/939b6d5c028a77891a067309a6778e54.jpg",
      "https://i.pinimg.com/736x/51/73/a4/5173a4b7f17baf4c20e7e08a25e37180.jpg",
      "https://i.pinimg.com/736x/8b/30/6a/8b306ac3a56cc25f66a509a8027216bc.jpg",
      "https://i.pinimg.com/736x/26/44/60/26446051bf2130968ea0a0f76122f774.jpg",
      "https://i.pinimg.com/736x/b2/f5/0a/b2f50ae6f1007c9f4c077f294b507c0b.jpg",
      "https://i.pinimg.com/736x/83/3f/d6/833fd6b1333f17534f86a96412abd8b2.jpg",
      "https://i.pinimg.com/736x/e2/99/8d/e2998d8d352f924318090c6b452c405a.jpg",
      "https://i.pinimg.com/736x/c6/81/13/c681130e3dac7a269a816370b2d0b34f.jpg",
      "https://i.pinimg.com/736x/24/52/c4/2452c4d18a9b1889508ef01eab0d8e7e.jpg",
      "https://i.pinimg.com/736x/d4/d0/f8/d4d0f8051c7c0c4c8d9bc12e59bcc456.jpg",
      "https://i.pinimg.com/736x/5d/8b/07/5d8b07d84d21ffb75592d1d3430bd6ad.jpg",
      "https://i.pinimg.com/736x/5d/4e/66/5d4e66e02604daf24e4f90c170fdc623.jpg",
      "https://i.pinimg.com/736x/1e/74/f7/1e74f7d6719a1b71db945df1b074fae5.jpg"
    ],
    link: "/services"
  },
  {
    title: "Immobilier & Terrains",
    description: "Vente de terrains et de biens immobiliers sélectionnés pour leur potentiel.",
    icon: HomeIcon,
    images: [
      "https://i.pinimg.com/736x/c4/62/e2/c462e2af008cefdf8431da9dcb77ec87.jpg",
      "https://i.pinimg.com/736x/60/59/99/605999a3def1d14ac467e689458c54a3.jpg",
      "https://i.pinimg.com/736x/75/2d/23/752d233dd726f526fb3d78bb7395683c.jpg",
      "https://i.pinimg.com/736x/7d/49/e8/7d49e810c161bdbe0dc1afee1ff5af64.jpg"
    ],
    link: "/immobilier"
  }
];

export default function Home() {
  const { setIsPresentationActive } = usePresentation();
  const { scrollYProgress } = useScroll();
  const y1 = useTransform(scrollYProgress, [0, 1], [0, -200]);
  const y2 = useTransform(scrollYProgress, [0, 1], [0, 200]);
  
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => {
      if (video.currentTime >= 10) {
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
    <div className="w-full overflow-hidden">
      {/* Hero Section */}
      <section id="hero" className="relative min-h-screen lg:h-screen flex items-center justify-center overflow-hidden bg-brand-dark py-20 lg:py-0">
        <motion.div 
          style={{ y: y1 }}
          className="absolute inset-0 z-0"
        >
          <video
            ref={videoRef}
            src="https://v1.pinimg.com/videos/iht/expMp4/4c/a0/f6/4ca0f630dd9642154aff48d7ecf4b6da_720w.mp4"
            autoPlay
            loop
            muted
            playsInline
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
            <span className="inline-block px-3 py-1 md:px-4 md:py-1.5 bg-brand-green/20 border border-brand-green/30 rounded-full text-brand-green text-[8px] md:text-sm font-bold tracking-widest uppercase mb-4 md:mb-6">
              Expertise Architecturale & Immobilière
            </span>
            <h1 className="text-3xl sm:text-5xl md:text-7xl lg:text-8xl font-display font-bold text-white mb-4 md:mb-6 leading-tight">
              Votre rêve en <span className="text-brand-green italic">réalité</span>
            </h1>
            <p className="text-xs sm:text-base md:text-xl text-gray-300 max-w-2xl mx-auto mb-6 md:mb-10 leading-relaxed px-4">
              MADAGASCAR DESIGNER transforme vos visions les plus ambitieuses en chefs-d'œuvre architecturaux durables et élégants.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 md:gap-4">
              <button 
                onClick={() => setIsPresentationActive(true)}
                className="w-full sm:w-auto bg-brand-green text-brand-dark px-6 py-2.5 md:px-10 md:py-4 rounded-full font-bold text-xs md:text-lg hover:bg-white transition-all flex items-center justify-center gap-2 group"
              >
                <Play size={14} className="md:w-5 md:h-5" fill="currentColor" />
                Présentation Immersive
              </button>
              <Link 
                to="/devis" 
                className="w-full sm:w-auto bg-white text-brand-dark px-6 py-2.5 md:px-10 md:py-4 rounded-full font-bold text-xs md:text-lg hover:bg-brand-green transition-all flex items-center justify-center gap-2 group"
              >
                Demander un devis
                <ArrowRight size={14} className="md:w-5 md:h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </motion.div>
        </div>

        <div className="absolute bottom-6 md:bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-white/40 hidden sm:flex">
          <span className="text-[10px] uppercase tracking-widest font-bold">Découvrir</span>
          <motion.div 
            animate={{ y: [0, 10, 0] }} 
            transition={{ repeat: Infinity, duration: 2 }}
            className="w-px h-8 md:h-12 bg-gradient-to-b from-brand-green to-transparent"
          />
        </div>
      </section>

      {/* Conviction Section (Specifically targeted by Immersive Presentation) */}
      <AnimatedSection>
        <section id="conviction" className="py-16 md:py-24 bg-brand-dark flex flex-col justify-center items-center text-center px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&q=80&w=2000')] opacity-10 mix-blend-overlay bg-cover bg-center"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-brand-dark via-brand-dark/80 to-brand-dark"></div>
        <div className="relative z-10 max-w-4xl mx-auto">
          <div className="w-12 h-1 bg-brand-green mx-auto mb-8 rounded-full"></div>
          <h2 className="text-3xl md:text-5xl lg:text-5xl font-display font-light text-white mb-6 leading-tight">
            Notre conviction est simple : chaque projet est le <span className="text-brand-green font-bold italic">rêve de toute une vie</span>.
          </h2>
          <p className="text-sm md:text-xl text-gray-400 font-light leading-relaxed max-w-3xl mx-auto">
            Nous mettons une touche humaine et passionnée dans tout ce que nous créons pour vous. Madagascar Designer conçoit avec l'âme et réalise avec excellence.
          </p>
        </div>
      </section>
      </AnimatedSection>

      {/* Services Section */}
      <AnimatedSection>
        <section id="services" className="py-12 md:py-32 px-6 bg-white relative">
        <div className="max-w-7xl mx-auto">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-10 md:mb-28"
          >
            <h2 className="text-brand-green font-bold tracking-widest uppercase text-[8px] md:text-sm mb-2 md:mb-4">Nos Services</h2>
            <p className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-display font-bold text-brand-dark mb-4 md:mb-6">Une expertise complète pour vos projets</p>
            <div className="w-16 md:w-20 h-1 md:h-1.5 bg-brand-green mx-auto rounded-full"></div>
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
                <Link to={service.link} className="block h-full">
                  <div className="h-64 overflow-hidden">
                    <ImageSlideshow 
                      images={service.images} 
                      alt={service.title} 
                      className="w-full h-full"
                    />
                  </div>
                  <div className="p-6 md:p-8">
                    <div className="w-10 h-10 md:w-14 md:h-14 bg-brand-green rounded-2xl flex items-center justify-center mb-6 group-hover:rotate-6 transition-transform">
                      <service.icon size={16} className="md:w-7 md:h-7 text-brand-dark" />
                    </div>
                    <h3 className="text-xl md:text-2xl font-display font-bold mb-3 md:mb-4 text-brand-dark">{service.title}</h3>
                    <p className="text-sm md:text-base text-gray-600 mb-4 md:mb-6 leading-relaxed">{service.description}</p>
                    <div className="flex items-center gap-2 text-brand-green font-bold group-hover:gap-3 md:gap-4 transition-all">
                      En savoir plus <ArrowRight size={16} className="md:w-[18px] md:h-[18px]" />
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
      </AnimatedSection>

      {/* CTA Section */}
      <AnimatedSection>
        <section id="cta" className="py-12 md:py-32 px-6 bg-brand-dark relative overflow-hidden">
        <motion.div 
          style={{ x: y2 }}
          className="absolute top-0 right-0 w-1/2 h-full bg-brand-green/5 skew-x-12 translate-x-1/4"
        />
        <div className="max-w-7xl mx-auto relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8 md:p-12 md:gap-24">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-4xl md:text-5xl lg:text-7xl font-display font-bold text-white mb-6 md:mb-10 leading-tight">
              Prêt à lancer votre <span className="text-brand-green">projet d'exception</span> ?
            </h2>
            <div className="space-y-4 md:space-y-6 mb-8 md:mb-12">
              {[
                "Accompagnement personnalisé de A à Z",
                "Rendus 3D photoréalistes inclus",
                "Respect des délais et des budgets",
                "Expertise locale et internationale"
              ].map((item, i) => (
                <div 
                  key={i} 
                  className="flex items-center gap-3 md:gap-4 text-gray-300 text-xs md:text-lg"
                >
                  <CheckCircle2 className="text-brand-green md:w-6 md:h-6" size={14} />
                  <span>{item}</span>
                </div>
              ))}
            </div>
            <Link 
              to="/devis" 
              className="inline-flex items-center gap-3 bg-brand-green text-brand-dark px-6 py-3 md:px-12 md:py-5 rounded-full font-bold text-xs md:text-lg hover:bg-white transition-all"
            >
              Obtenir un devis gratuit <ArrowRight size={14} className="md:w-5 md:h-5" />
            </Link>
          </div>
          <div className="relative mt-12 lg:mt-0">
            <div className="w-72 h-72 md:w-96 md:h-96 rounded-3xl overflow-hidden shadow-2xl">
              <SmartImage 
                id="cta-main"
                src="https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&q=80&w=800" 
                alt="Architecture Detail" 
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute -bottom-6 -left-6 w-48 h-48 md:w-64 md:h-64 rounded-3xl overflow-hidden shadow-2xl border-4 border-brand-dark">
              <SmartImage 
                id="cta-sub"
                src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&q=80&w=800" 
                alt="Interior Design" 
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>
      </AnimatedSection>
      
      {/* Contact Section */}
      <section id="contact" className="py-12 md:py-32 px-6 bg-brand-light">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 md:p-12 md:gap-24 items-center">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="text-brand-green font-bold tracking-widest uppercase text-[8px] md:text-sm mb-3 md:mb-6">Contactez-nous</h2>
              <p className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-display font-bold text-brand-dark mb-4 md:mb-10">Parlons de votre <span className="text-brand-green">futur projet</span></p>
              <p className="text-gray-600 text-xs md:text-lg mb-6 md:mb-12 leading-relaxed">
                Notre équipe d'experts est à votre écoute pour transformer vos idées en réalité. Que ce soit pour une villa, un aménagement urbain ou un conseil immobilier, nous sommes là pour vous.
              </p>
              <div className="space-y-6 md:space-y-8">
                <div className="flex items-center gap-3 md:gap-6">
                  <div className="w-10 h-10 md:w-16 md:h-16 bg-white rounded-xl md:rounded-2xl shadow-lg flex items-center justify-center text-brand-green">
                    <Phone size={14} className="md:w-7 md:h-7" />
                  </div>
                  <div>
                    <span className="block text-[8px] md:text-xs font-bold uppercase text-gray-400 mb-0.5 md:mb-1">Téléphone</span>
                    <span className="font-bold text-brand-dark text-xs md:text-lg">+261 34 04 999 99</span>
                  </div>
                </div>
                <div className="flex items-center gap-3 md:gap-6">
                  <div className="w-10 h-10 md:w-16 md:h-16 bg-white rounded-xl md:rounded-2xl shadow-lg flex items-center justify-center text-brand-green">
                    <Mail size={14} className="md:w-7 md:h-7" />
                  </div>
                  <div>
                    <span className="block text-[8px] md:text-xs font-bold uppercase text-gray-400 mb-0.5 md:mb-1">Email</span>
                    <span className="font-bold text-brand-dark text-xs md:text-lg">madesign.architect3d@gmail.com</span>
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
        const fileToUpload = await turboCompressImage(file, 0.85);
        attachmentUrl = await turboUploadFile(fileToUpload, 'attachments', file.name);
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

