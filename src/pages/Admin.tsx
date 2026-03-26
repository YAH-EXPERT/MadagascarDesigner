import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  Image as ImageIcon, 
  Plus, 
  Trash2, 
  Edit2, 
  Save, 
  X, 
  CheckCircle, 
  AlertCircle,
  Loader2,
  LogOut,
  ArrowLeft,
  Settings,
  Eye,
  EyeOff,
  GripVertical,
  Zap,
  Lock
} from 'lucide-react';
import { 
  collection, 
  addDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  orderBy, 
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../App';
import { useSiteConfig, PageConfig } from '../contexts/SiteConfigContext';
import { 
  DndContext, 
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface SortableItemProps {
  page: PageConfig;
  onToggle: (id: string, visible: boolean) => void;
}

const SortablePageItem = ({ page, onToggle }: SortableItemProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: page.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-4 p-4 bg-white border border-zinc-200 rounded-xl mb-2 group"
    >
      <button {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing text-zinc-400 hover:text-zinc-900">
        <GripVertical size={20} />
      </button>
      
      <div className="flex-1">
        <h4 className="font-bold text-zinc-900">{page.name}</h4>
        <p className="text-xs text-zinc-500">{page.path}</p>
      </div>

      <button
        onClick={() => onToggle(page.id, !page.visible)}
        className={`p-2 rounded-lg transition-all ${
          page.visible ? 'bg-green-50 text-green-600' : 'bg-zinc-100 text-zinc-400'
        }`}
      >
        {page.visible ? <Eye size={20} /> : <EyeOff size={20} />}
      </button>
    </div>
  );
};

interface PortfolioItem {
  id: string;
  title: string;
  category: string;
  image: string;
  location: string;
  year: string;
  description?: string;
  createdAt: Timestamp;
}

const CATEGORIES = [
  { id: 'architecture', label: 'Architecture' },
  { id: 'interieur', label: 'Architecture d\'Intérieur' },
  { id: 'urbain', label: 'Urbanisme' },
  { id: 'paysage', label: 'Paysage' }
];

const Admin: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'portfolio' | 'config'>('portfolio');
  
  const { config, isMDMode, setMDMode, updatePageVisibility, updatePageOrder, saveConfig, isSaving } = useSiteConfig();
  const [showPasscodeModal, setShowPasscodeModal] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [passcodeError, setPasscodeError] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = config.pages.findIndex((p) => p.id === active.id);
      const newIndex = config.pages.findIndex((p) => p.id === over.id);
      
      const newPages = arrayMove(config.pages, oldIndex, newIndex);
      updatePageOrder(newPages);
    }
  };

  const handleMDModeToggle = () => {
    if (isMDMode) {
      setMDMode(false);
    } else {
      setShowPasscodeModal(true);
    }
  };

  const validatePasscode = (e: React.FormEvent) => {
    e.preventDefault();
    if (setMDMode(true, passcode)) {
      setShowPasscodeModal(false);
      setPasscode('');
      setPasscodeError(false);
      setSuccess('Mode MD activé ! Vous pouvez maintenant éditer les images directement sur le site.');
    } else {
      setPasscodeError(true);
    }
  };
  
  // Form state
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    category: 'architecture',
    image: '',
    location: '',
    year: new Date().getFullYear().toString(),
    description: ''
  });

  useEffect(() => {
    if (!loading && !isAdmin) {
      navigate('/');
    }
  }, [isAdmin, loading, navigate]);

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    try {
      setLoading(true);
      const q = query(collection(db, 'portfolio'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const fetchedItems = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as PortfolioItem[];
      setItems(fetchedItems);
    } catch (err) {
      console.error('Error fetching portfolio:', err);
      setError('Erreur lors du chargement du portfolio.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    try {
      if (editingId) {
        // Update
        const itemRef = doc(db, 'portfolio', editingId);
        await updateDoc(itemRef, {
          ...formData,
          updatedAt: serverTimestamp()
        });
        setSuccess('Projet mis à jour avec succès !');
      } else {
        // Create
        await addDoc(collection(db, 'portfolio'), {
          ...formData,
          createdAt: serverTimestamp()
        });
        setSuccess('Nouveau projet ajouté avec succès !');
      }
      
      resetForm();
      fetchItems();
    } catch (err) {
      console.error('Error saving project:', err);
      setError('Erreur lors de l\'enregistrement du projet.');
    }
  };

  const handleEdit = (item: PortfolioItem) => {
    setFormData({
      title: item.title,
      category: item.category,
      image: item.image,
      location: item.location,
      year: item.year,
      description: item.description || ''
    });
    setEditingId(item.id);
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce projet ?')) return;

    try {
      await deleteDoc(doc(db, 'portfolio', id));
      setSuccess('Projet supprimé avec succès.');
      fetchItems();
    } catch (err) {
      console.error('Error deleting project:', err);
      setError('Erreur lors de la suppression.');
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      category: 'architecture',
      image: '',
      location: '',
      year: new Date().getFullYear().toString(),
      description: ''
    });
    setEditingId(null);
    setIsEditing(false);
  };

  if (loading && items.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50">
        <Loader2 className="w-8 h-8 animate-spin text-zinc-900" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 pt-24 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900 flex items-center gap-2">
              <LayoutDashboard className="w-8 h-8" />
              Espace Administration
            </h1>
            <p className="text-zinc-500 mt-1">Gérez vos projets et la configuration du site</p>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={handleMDModeToggle}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold transition-all ${
                isMDMode 
                  ? 'bg-brand-green text-brand-dark shadow-lg shadow-brand-green/20' 
                  : 'bg-zinc-900 text-white hover:bg-zinc-800'
              }`}
            >
              <Zap className={`w-4 h-4 ${isMDMode ? 'fill-current' : ''}`} />
              {isMDMode ? 'Mode MD Actif' : 'Activer Mode MD'}
            </button>
            <button 
              onClick={() => navigate('/')}
              className="flex items-center gap-2 px-4 py-2 text-zinc-600 hover:text-zinc-900 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Retour au site
            </button>
            <button 
              onClick={() => auth.signOut()}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-zinc-200 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Déconnexion
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-8 border-b border-zinc-200">
          <button
            onClick={() => setActiveTab('portfolio')}
            className={`pb-4 px-2 font-bold text-sm transition-all relative ${
              activeTab === 'portfolio' ? 'text-brand-dark' : 'text-zinc-400 hover:text-zinc-600'
            }`}
          >
            Portfolio
            {activeTab === 'portfolio' && (
              <motion.div layoutId="tab-active" className="absolute bottom-0 left-0 right-0 h-1 bg-brand-green" />
            )}
          </button>
          <button
            onClick={() => setActiveTab('config')}
            className={`pb-4 px-2 font-bold text-sm transition-all relative ${
              activeTab === 'config' ? 'text-brand-dark' : 'text-zinc-400 hover:text-zinc-600'
            }`}
          >
            Configuration du Site
            {activeTab === 'config' && (
              <motion.div layoutId="tab-active" className="absolute bottom-0 left-0 right-0 h-1 bg-brand-green" />
            )}
          </button>
        </div>

        {/* Notifications */}
        <AnimatePresence>
          {error && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center gap-3"
            >
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              {error}
              <button onClick={() => setError(null)} className="ml-auto"><X className="w-4 h-4" /></button>
            </motion.div>
          )}
          {success && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-6 p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg flex items-center gap-3"
            >
              <CheckCircle className="w-5 h-5 flex-shrink-0" />
              {success}
              <button onClick={() => setSuccess(null)} className="ml-auto"><X className="w-4 h-4" /></button>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {activeTab === 'portfolio' ? (
            <motion.div 
              key="portfolio"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-8"
            >
              {/* Form Section */}
              <div className="lg:col-span-1">
                <div className="bg-white rounded-xl shadow-sm border border-zinc-200 p-6 sticky top-28">
                  <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
                    {editingId ? <Edit2 className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                    {editingId ? 'Modifier le projet' : 'Ajouter un projet'}
                  </h2>
                  
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-zinc-700 mb-1">Titre du projet</label>
                      <input 
                        type="text"
                        required
                        value={formData.title}
                        onChange={(e) => setFormData({...formData, title: e.target.value})}
                        className="w-full px-4 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none transition-all"
                        placeholder="ex: Villa Moderne"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-zinc-700 mb-1">Catégorie</label>
                      <select 
                        value={formData.category}
                        onChange={(e) => setFormData({...formData, category: e.target.value})}
                        className="w-full px-4 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none transition-all"
                      >
                        {CATEGORIES.map(cat => (
                          <option key={cat.id} value={cat.id}>{cat.label}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-zinc-700 mb-1">URL de l'image</label>
                      <div className="relative">
                        <input 
                          type="url"
                          required
                          value={formData.image}
                          onChange={(e) => setFormData({...formData, image: e.target.value})}
                          className="w-full px-4 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none transition-all"
                          placeholder="https://images.unsplash.com/..."
                        />
                        <ImageIcon className="absolute right-3 top-2.5 w-5 h-5 text-zinc-400" />
                      </div>
                      {formData.image && (
                        <div className="mt-2 aspect-video rounded-lg overflow-hidden border border-zinc-200 bg-zinc-100">
                          <img 
                            src={formData.image} 
                            alt="Preview" 
                            className="w-full h-full object-cover"
                            onError={(e) => (e.currentTarget.src = 'https://via.placeholder.com/400x225?text=Image+Invalide')}
                          />
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-zinc-700 mb-1">Lieu</label>
                        <input 
                          type="text"
                          required
                          value={formData.location}
                          onChange={(e) => setFormData({...formData, location: e.target.value})}
                          className="w-full px-4 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none transition-all"
                          placeholder="Paris, FR"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-zinc-700 mb-1">Année</label>
                        <input 
                          type="text"
                          required
                          value={formData.year}
                          onChange={(e) => setFormData({...formData, year: e.target.value})}
                          className="w-full px-4 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-zinc-700 mb-1">Description (optionnel)</label>
                      <textarea 
                        value={formData.description}
                        onChange={(e) => setFormData({...formData, description: e.target.value})}
                        rows={3}
                        className="w-full px-4 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none transition-all resize-none"
                        placeholder="Détails du projet..."
                      />
                    </div>

                    <div className="flex gap-3 pt-4">
                      <button 
                        type="submit"
                        className="flex-1 bg-zinc-900 text-white py-2 rounded-lg font-medium hover:bg-zinc-800 transition-colors flex items-center justify-center gap-2"
                      >
                        <Save className="w-4 h-4" />
                        {editingId ? 'Mettre à jour' : 'Enregistrer'}
                      </button>
                      {isEditing && (
                        <button 
                          type="button"
                          onClick={resetForm}
                          className="px-4 py-2 border border-zinc-300 rounded-lg text-zinc-600 hover:bg-zinc-50 transition-colors"
                        >
                          Annuler
                        </button>
                      )}
                    </div>
                  </form>
                </div>
              </div>

              {/* List Section */}
              <div className="lg:col-span-2">
                <div className="bg-white rounded-xl shadow-sm border border-zinc-200 overflow-hidden">
                  <div className="p-6 border-bottom border-zinc-100 flex items-center justify-between">
                    <h2 className="text-xl font-semibold">Projets existants ({items.length})</h2>
                    <button 
                      onClick={fetchItems}
                      className="text-sm text-zinc-500 hover:text-zinc-900 transition-colors"
                    >
                      Actualiser
                    </button>
                  </div>
                  
                  <div className="divide-y divide-zinc-100">
                    {items.length === 0 ? (
                      <div className="p-12 text-center">
                        <ImageIcon className="w-12 h-12 text-zinc-200 mx-auto mb-4" />
                        <p className="text-zinc-500">Aucun projet trouvé. Commencez par en ajouter un.</p>
                      </div>
                    ) : (
                      items.map((item) => (
                        <div key={item.id} className="p-6 flex flex-col sm:flex-row gap-6 hover:bg-zinc-50 transition-colors group">
                          <div 
                            className="w-full sm:w-40 h-28 rounded-lg overflow-hidden border border-zinc-200 flex-shrink-0 cursor-pointer"
                            onClick={() => handleEdit(item)}
                          >
                            <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-4">
                              <div>
                                <h3 className="text-lg font-semibold text-zinc-900 truncate">{item.title}</h3>
                                <p className="text-sm text-zinc-500 flex items-center gap-2 mt-1">
                                  <span className="px-2 py-0.5 bg-zinc-100 rounded text-xs font-medium uppercase tracking-wider">
                                    {CATEGORIES.find(c => c.id === item.category)?.label}
                                  </span>
                                  • {item.location} • {item.year}
                                </p>
                              </div>
                              <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button 
                                  onClick={() => handleEdit(item)}
                                  className="p-2 text-zinc-400 hover:text-zinc-900 hover:bg-white rounded-lg border border-transparent hover:border-zinc-200 transition-all"
                                  title="Modifier"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button 
                                  onClick={() => handleDelete(item.id)}
                                  className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg border border-transparent hover:border-red-100 transition-all"
                                  title="Supprimer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                            {item.description && (
                              <p className="text-sm text-zinc-600 mt-2 line-clamp-2">{item.description}</p>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="config"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-8"
            >
              <div className="lg:col-span-2">
                <div className="bg-white rounded-xl shadow-sm border border-zinc-200 p-8">
                  <div className="flex items-center justify-between mb-8">
                    <div>
                      <h2 className="text-2xl font-display font-bold text-brand-dark">Gestion des Pages</h2>
                      <p className="text-zinc-500">Activez, désactivez ou réorganisez les pages du menu.</p>
                    </div>
                    <button
                      onClick={saveConfig}
                      disabled={isSaving}
                      className="bg-brand-green text-brand-dark px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-brand-dark hover:text-white transition-all disabled:opacity-50"
                    >
                      {isSaving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                      Enregistrer les changements
                    </button>
                  </div>

                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                  >
                    <SortableContext
                      items={config.pages.map(p => p.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      {config.pages.map((page) => (
                        <SortablePageItem 
                          key={page.id} 
                          page={page} 
                          onToggle={updatePageVisibility}
                        />
                      ))}
                    </SortableContext>
                  </DndContext>
                </div>
              </div>

              <div className="lg:col-span-1">
                <div className="bg-brand-dark rounded-xl p-8 text-white space-y-6">
                  <div className="w-12 h-12 bg-brand-green rounded-2xl flex items-center justify-center text-brand-dark">
                    <Zap size={24} fill="currentColor" />
                  </div>
                  <h3 className="text-xl font-display font-bold">Mode MD (Modification Directe)</h3>
                  <p className="text-zinc-400 text-sm leading-relaxed">
                    Activez le mode MD pour éditer les images directement sur le site. Une fois activé, cliquez sur n'importe quelle image pour la modifier, la zoomer ou la remplacer.
                  </p>
                  <button
                    onClick={handleMDModeToggle}
                    className={`w-full py-4 rounded-xl font-bold transition-all flex items-center justify-center gap-2 ${
                      isMDMode 
                        ? 'bg-brand-green text-brand-dark' 
                        : 'bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    {isMDMode ? <CheckCircle size={18} /> : <Lock size={18} />}
                    {isMDMode ? 'Mode MD Activé' : 'Activer Mode MD'}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Passcode Modal */}
        <AnimatePresence>
          {showPasscodeModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-brand-dark/80 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="bg-white rounded-[32px] p-8 max-w-sm w-full shadow-2xl text-center"
              >
                <div className="w-16 h-16 bg-brand-green/20 rounded-2xl flex items-center justify-center mx-auto mb-6 text-brand-green">
                  <Lock size={32} />
                </div>
                <h3 className="text-2xl font-display font-bold text-brand-dark mb-2">Code d'accès requis</h3>
                <p className="text-zinc-500 mb-8 text-sm">Veuillez saisir le code sécurisé pour activer le mode MD.</p>
                
                <form onSubmit={validatePasscode} className="space-y-4">
                  <input
                    type="password"
                    autoFocus
                    value={passcode}
                    onChange={(e) => {
                      setPasscode(e.target.value);
                      setPasscodeError(false);
                    }}
                    className={`w-full bg-zinc-50 border rounded-2xl p-4 text-center text-2xl tracking-[1em] font-bold focus:outline-none transition-all ${
                      passcodeError ? 'border-red-500 ring-4 ring-red-100' : 'border-zinc-200 focus:ring-4 focus:ring-brand-green/20'
                    }`}
                    placeholder="••••"
                  />
                  {passcodeError && (
                    <p className="text-red-500 text-xs font-bold uppercase tracking-widest">Code incorrect</p>
                  )}
                  <div className="flex gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => setShowPasscodeModal(false)}
                      className="flex-1 py-4 text-zinc-500 font-bold hover:text-zinc-900 transition-colors"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="flex-1 bg-brand-dark text-white py-4 rounded-2xl font-bold hover:bg-brand-green hover:text-brand-dark transition-all"
                    >
                      Valider
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Admin;
