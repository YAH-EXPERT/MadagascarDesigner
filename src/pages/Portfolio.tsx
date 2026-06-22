import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Layout, Building2, Home as HomeIcon, Map as MapIcon, TreePine, ArrowRight, Eye, Loader2, X, FileText, Download, ImageIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { SmartImage } from '../components/SmartImage';
import { db } from '../firebase';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const categories = [
  { id: 'all', label: 'Tous les projets', icon: Layout },
  { id: 'architecture', label: 'Architecture', icon: Building2 },
  { id: 'interieur', label: 'Intérieur', icon: HomeIcon },
  { id: 'urbain', label: 'Urbain', icon: MapIcon },
  { id: 'paysage', label: 'Paysage', icon: TreePine },
];

const initialProjects = [
  {
    id: '1',
    title: "Villa Horizon",
    category: "architecture",
    image: "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&q=80&w=800",
    location: "Antananarivo",
    year: "2023"
  },
  {
    id: '2',
    title: "Résidence Emerald",
    category: "architecture",
    image: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&q=80&w=800",
    location: "Nosy Be",
    year: "2024"
  },
  {
    id: '3',
    title: "Penthouse Modern",
    category: "interieur",
    image: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&q=80&w=800",
    location: "Antananarivo",
    year: "2023"
  },
  {
    id: '4',
    title: "Parc Urbain Central",
    category: "urbain",
    image: "https://images.unsplash.com/photo-1700689807667-82630348b301?auto=format&fit=crop&q=80&w=800",
    location: "Tamatave",
    year: "2022"
  },
  {
    id: '5',
    title: "Jardin Zen Villa",
    category: "paysage",
    image: "https://i.pinimg.com/736x/93/9b/6d/939b6d5c028a77891a067309a6778e54.jpg",
    location: "Antsirabe",
    year: "2023"
  },
  {
    id: '6',
    title: "Showroom Design",
    category: "interieur",
    image: "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&q=80&w=800",
    location: "Antananarivo",
    year: "2024"
  }
];

export default function Portfolio() {
  const [filter, setFilter] = useState('all');
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProject, setSelectedProject] = useState<any | null>(null);
  const [showGallery, setShowGallery] = useState(false);
  const [showPlans, setShowPlans] = useState(false);

  const openProject = (project: any) => {
    setSelectedProject(project);
    setShowGallery(false);
    setShowPlans(false);
  };

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const q = query(collection(db, 'portfolio'), orderBy('createdAt', 'desc'));
        const querySnapshot = await getDocs(q);
        const fetchedProjects = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        
        if (fetchedProjects.length > 0) {
          setProjects(fetchedProjects);
        } else {
          setProjects(initialProjects);
        }
      } catch (error) {
        console.error("Error fetching projects:", error);
        setProjects(initialProjects);
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, []);

  const filteredProjects = filter === 'all' 
    ? projects 
    : projects.filter(p => p.category === filter);

  return (
    <div className="pt-32 pb-24 px-6 bg-brand-light min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16" id="portfolio-hero">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="text-4xl md:text-6xl font-display font-bold text-brand-dark mb-6">Notre <span className="text-brand-green">Portfolio</span></h1>
            <p className="text-gray-600 max-w-2xl mx-auto text-lg">Une sélection de nos réalisations les plus marquantes à travers Madagascar.</p>
          </motion.div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-center gap-4 mb-16">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setFilter(cat.id)}
              className={cn(
                "flex items-center gap-2 px-6 py-3 rounded-full font-bold text-sm transition-all",
                filter === cat.id 
                  ? "bg-brand-dark text-white shadow-xl shadow-brand-dark/20" 
                  : "bg-white text-gray-500 hover:bg-brand-green/10 hover:text-brand-green"
              )}
            >
              <cat.icon size={18} />
              {cat.label}
            </button>
          ))}
        </div>

        {/* Grid */}
        {loading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="w-12 h-12 text-brand-green animate-spin" />
          </div>
        ) : (
          <motion.div 
            layout
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
          >
            <AnimatePresence mode="popLayout">
              {filteredProjects.map((project) => (
                <motion.div
                  key={project.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.4 }}
                  className="group relative h-[450px] rounded-[40px] overflow-hidden shadow-2xl bg-brand-dark"
                >
                  <SmartImage 
                    id={`portfolio_${project.id}`}
                    src={project.image} 
                    alt={project.title} 
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 opacity-80 group-hover:opacity-100"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-dark via-brand-dark/20 to-transparent opacity-60 group-hover:opacity-40 transition-opacity"></div>
                  
                  <div className="absolute inset-0 p-8 flex flex-col justify-end translate-y-4 group-hover:translate-y-0 transition-transform duration-500">
                    <div className="flex items-center justify-between mb-4">
                      <span className="px-4 py-1.5 bg-brand-green text-brand-dark rounded-full text-[10px] font-bold uppercase tracking-widest">
                        {categories.find(c => c.id === project.category)?.label || project.category}
                      </span>
                      <span className="text-white/60 text-xs font-bold">{project.year}</span>
                    </div>
                    <h3 className="text-3xl font-display font-bold text-white mb-2 group-hover:text-brand-green transition-colors">
                      {project.title}
                    </h3>
                    <p className="text-white/60 text-sm mb-6 flex items-center gap-2">
                      <MapIcon size={14} className="text-brand-green" />
                      {project.location}, Madagascar
                    </p>
                    
                    <div className="flex items-center gap-4 opacity-0 group-hover:opacity-100 transition-opacity duration-500 delay-100">
                      <button 
                        onClick={() => openProject(project)}
                        className="flex-1 bg-white text-brand-dark py-3 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-brand-green transition-colors"
                      >
                        <Eye size={18} /> Voir le projet
                      </button>
                      <button 
                        onClick={() => openProject(project)}
                        className="w-12 h-12 bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl flex items-center justify-center text-white hover:bg-brand-green hover:text-brand-dark transition-all"
                      >
                        <ArrowRight size={20} />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        {/* CTA */}
        <div className="mt-24 text-center">
          <p className="text-gray-500 font-bold uppercase tracking-widest text-sm mb-8">Vous avez un projet en tête ?</p>
          <Link 
            to="/devis" 
            className="inline-flex items-center gap-3 bg-brand-green text-brand-dark px-12 py-5 rounded-full font-bold text-lg hover:bg-brand-dark hover:text-white transition-all shadow-2xl shadow-brand-green/20"
          >
            Commencez votre projet <ArrowRight size={20} />
          </Link>
        </div>
      </div>

      {/* Project Details Modal */}
      <AnimatePresence>
        {selectedProject && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-brand-dark/90 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white max-w-5xl w-full max-h-[90vh] overflow-y-auto rounded-[32px] shadow-2xl relative"
            >
              {/* Close button */}
              <button 
                onClick={() => setSelectedProject(null)}
                className="absolute top-6 right-6 z-10 w-12 h-12 bg-white/50 backdrop-blur-md rounded-full flex items-center justify-center text-brand-dark hover:bg-brand-dark hover:text-white transition-all shadow-lg"
              >
                <X size={24} />
              </button>

              {/* Cover Image */}
              <div className="h-[40vh] sm:h-[50vh] relative min-h-[300px]">
                <img loading="lazy"
                  src={selectedProject.image} 
                  alt={selectedProject.title} 
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-brand-dark via-brand-dark/20 to-transparent opacity-80"></div>
                <div className="absolute bottom-0 left-0 right-0 p-8 sm:p-12">
                  <span className="px-4 py-1.5 bg-brand-green text-brand-dark rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-widest mb-4 inline-block">
                    {categories.find(c => c.id === selectedProject.category)?.label || selectedProject.category}
                  </span>
                  <h2 className="text-4xl sm:text-5xl md:text-6xl font-display font-bold text-white mb-2">{selectedProject.title}</h2>
                  <p className="text-white/80 flex items-center gap-2 text-sm sm:text-base">
                    <MapIcon size={16} className="text-brand-green" />
                    {selectedProject.location}, Madagascar • {selectedProject.year}
                  </p>
                </div>
              </div>

              {/* Content */}
              <div className="p-8 sm:p-12">
                {selectedProject.description ? (
                  <div className="max-w-3xl mb-12">
                     <h3 className="text-sm font-bold uppercase tracking-widest text-gray-400 mb-4">À propos du projet</h3>
                     <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{selectedProject.description}</p>
                  </div>
                ) : null}

                {/* Gallery */}
                {selectedProject.gallery && selectedProject.gallery.length > 0 && (
                  <div className="mb-12">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-gray-400 mb-6 flex items-center gap-2">
                       Galerie de Rendus <span className="flex-1 h-px bg-gray-200"></span>
                    </h3>
                    
                    {!showGallery ? (
                      <button 
                        onClick={() => setShowGallery(true)}
                        className="w-full py-8 border-2 border-dashed border-gray-200 rounded-3xl flex flex-col items-center justify-center text-gray-500 hover:text-brand-dark hover:border-brand-green hover:bg-brand-green/5 transition-all group"
                      >
                        <ImageIcon size={32} className="mb-3 text-gray-400 group-hover:text-brand-green transition-colors" />
                        <span className="font-bold text-lg">Voir la galerie ({selectedProject.gallery.length} images)</span>
                        <span className="text-xs uppercase tracking-widest mt-2 opacity-60">Cliquer pour charger les images</span>
                      </button>
                    ) : (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }} 
                        animate={{ opacity: 1, height: 'auto' }} 
                        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
                      >
                        {selectedProject.gallery.map((img: string, idx: number) => (
                          <motion.div 
                            initial={{ opacity: 0, scale: 0.9 }} 
                            animate={{ opacity: 1, scale: 1 }} 
                            transition={{ delay: idx * 0.1 }}
                            key={idx} 
                            className="aspect-[4/3] rounded-2xl overflow-hidden shadow-lg border border-gray-100"
                          >
                            <img src={img || undefined} alt={`${selectedProject.title} rendu ${idx + 1}`} className="w-full h-full object-cover hover:scale-105 transition-transform duration-700" loading="lazy" />
                          </motion.div>
                        ))}
                      </motion.div>
                    )}
                  </div>
                )}

                {/* Plans */}
                {selectedProject.plans && selectedProject.plans.length > 0 && (
                  <div className="mb-8">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-gray-400 mb-6 flex items-center gap-2">
                       Plans Architecturaux <span className="flex-1 h-px bg-gray-200"></span>
                    </h3>
                    
                    {!showPlans ? (
                      <button 
                        onClick={() => setShowPlans(true)}
                        className="w-full py-8 border-2 border-dashed border-gray-200 rounded-3xl flex flex-col items-center justify-center text-gray-500 hover:text-brand-dark hover:border-brand-green hover:bg-brand-green/5 transition-all group"
                      >
                        <FileText size={32} className="mb-3 text-gray-400 group-hover:text-brand-green transition-colors" />
                        <span className="font-bold text-lg">Consulter les plans ({selectedProject.plans.length} documents)</span>
                        <span className="text-xs uppercase tracking-widest mt-2 opacity-60">Cliquer pour charger les documents techniques</span>
                      </button>
                    ) : (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }} 
                        animate={{ opacity: 1, height: 'auto' }}
                        className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                      >
                      {selectedProject.plans.map((url: string, idx: number) => {
                        const isPDF = url.toLowerCase().includes('.pdf') || url.includes('.pdf?');
                        
                        return (
                          <motion.div 
                            initial={{ opacity: 0, scale: 0.9 }} 
                            animate={{ opacity: 1, scale: 1 }} 
                            transition={{ delay: idx * 0.1 }}
                            key={idx} 
                            className="aspect-[4/3] rounded-2xl overflow-hidden shadow-lg border border-gray-100 bg-gray-50 flex items-center justify-center p-2 group relative"
                          >
                            {isPDF ? (
                              <div className="flex flex-col items-center gap-4 text-center p-6">
                                <div className="w-16 h-16 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center">
                                  <FileText size={32} />
                                </div>
                                <div>
                                  <p className="text-sm font-bold text-brand-dark mb-1">Plan Technique PDF</p>
                                  <p className="text-[10px] text-gray-400 uppercase tracking-widest uppercase font-bold">Document #{idx + 1}</p>
                                </div>
                                <a 
                                  href={url} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="mt-2 flex items-center gap-2 bg-brand-dark text-white px-6 py-2.5 rounded-full text-xs font-bold hover:bg-brand-green hover:text-brand-dark transition-all"
                                >
                                  <Download size={14} /> Télécharger
                                </a>
                              </div>
                            ) : (
                              <>
                                <img src={url || undefined} alt={`${selectedProject.title} plan ${idx + 1}`} className="max-w-full max-h-full object-contain" loading="lazy" />
                                <a 
                                  href={url} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="absolute inset-0 bg-brand-dark/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                                >
                                  <div className="bg-white p-3 rounded-full shadow-lg text-brand-dark">
                                    <Eye size={20} />
                                  </div>
                                </a>
                              </>
                            )}
                          </motion.div>
                        );
                      })}
                    </motion.div>
                    )}
                  </div>
                )}

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
