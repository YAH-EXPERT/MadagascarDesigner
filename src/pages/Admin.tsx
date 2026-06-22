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
  Lock,
  Paperclip,
  History,
  RotateCcw,
  Map,
  Download,
  Upload,
  ArrowUp,
  Menu,
  FileText,
  Layout,
  ArrowRight,
  Bot
} from 'lucide-react';
import { 
  collection, 
  addDoc, 
  getDocs, 
  getDoc,
  updateDoc, 
  deleteDoc, 
  doc, 
  setDoc,
  query, 
  orderBy, 
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { ref } from 'firebase/storage';
import { db, auth, storage } from '../firebase';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../App';
import { useSiteConfig, PageConfig } from '../contexts/SiteConfigContext';
import { turboCompressImage, turboUploadFile } from '../utils/turboUpload';
import { getChatResponse } from '../services/gemini';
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

interface RealEstateItem {
  id: string;
  title: string;
  type: string;
  location: string;
  price: number;
  surface: number;
  image: string;
  features: string[];
  gallery?: string[];
  createdAt: any;
}

interface PortfolioItem {
  id: string;
  title: string;
  category: string;
  image: string;
  location: string;
  year: string;
  description?: string;
  gallery?: string[];
  plans?: string[];
  createdAt: Timestamp;
}

const CATEGORIES = [
  { id: 'architecture', label: 'Architecture' },
  { id: 'interieur', label: 'Architecture d\'Intérieur' },
  { id: 'urbain', label: 'Urbanisme' },
  { id: 'paysage', label: 'Paysage' }
];

interface DragDropUploaderProps {
  onFilesSelected: (files: FileList | null) => void;
  children: (isDragging: boolean) => React.ReactNode;
  className?: string;
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
}

const DragDropUploader: React.FC<DragDropUploaderProps> = ({ onFilesSelected, children, className, accept, multiple, disabled }) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault(); 
    e.stopPropagation(); 
    if (e.type === 'dragenter' || e.type === 'dragover') setIsDragging(true);
    else if (e.type === 'dragleave') setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); 
    e.stopPropagation(); 
    setIsDragging(false);
    if (!disabled && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesSelected(e.dataTransfer.files);
    }
  };

  return (
    <label 
      className={`${className} ${isDragging && !disabled ? 'border-brand-green border-dashed bg-brand-green/5' : ''} ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
    >
      {children(isDragging)}
      <input type="file" className="hidden" accept={accept} multiple={multiple} disabled={disabled} onChange={(e) => onFilesSelected(e.target.files)} />
    </label>
  );
};

interface BotConfig {
  instructions: string;
  trainingFiles: string[];
  learnedKnowledge?: string[];
}

const Admin: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [realEstates, setRealEstates] = useState<RealEstateItem[]>([]);
  
  const [botConfig, setBotConfig] = useState<BotConfig>({
    instructions: '',
    trainingFiles: []
  });
  const [isSavingBot, setIsSavingBot] = useState(false);
  const [loading, setLoading] = useState(true);
  const [trainingChat, setTrainingChat] = useState<{role: 'user'|'bot', text: string}[]>([]);
  const [trainingInput, setTrainingInput] = useState('');
  const [isTrainingThinking, setIsTrainingThinking] = useState(false);
  
  const handleTrainingSend = async () => {
    if (!trainingInput.trim()) return;
    const msg = trainingInput.trim();
    setTrainingChat(prev => [...prev, {role: 'user', text: msg}]);
    setTrainingInput('');
    setIsTrainingThinking(true);
    
    try {
      // Pour forcer l'apprentissage, on le passe au getChatResponse
      // L'IA mémorise ça en arrière-plan via IndexedDB dans getChatResponse
      const response = await getChatResponse("TRAINING_MODE_FORCE: " + msg, trainingChat, 'fr');
      setTrainingChat(prev => [...prev, {role: 'user', text: msg}, {role: 'bot', text: response}]);
      // On l'ajoute aussi au botConfig textuellement si c'est une règle
      if (msg.toLowerCase().includes('mémorise') || msg.toLowerCase().includes('règle')) {
        setBotConfig(prev => ({
          ...prev,
           instructions: prev.instructions + `\n\nRÈGLE APPRISE : ${msg}`
        }));
      }
    } catch (e) {
      console.error(e);
      setTrainingChat(prev => [...prev, {role: 'user', text: msg}, {role: 'bot', text: "Erreur lors de l'apprentissage."}]);
    } finally {
      setIsTrainingThinking(false);
    }
  };
  const [uploadState, setUploadState] = useState({
    portfolioCover: { isUploading: false, progress: null as string | null },
    portfolioPlans: { isUploading: false, progress: null as string | null },
    portfolioGallery: { isUploading: false, progress: null as string | null },
    realEstateCover: { isUploading: false, progress: null as string | null },
    realEstateGallery: { isUploading: false, progress: null as string | null }
  });
  
  const updateUploadState = (key: keyof typeof uploadState, isUploading: boolean, progress: string | null = null) => {
    setUploadState(prev => ({ ...prev, [key]: { isUploading, progress } }));
  };

  const isPortfolioUploading = uploadState.portfolioCover.isUploading || uploadState.portfolioPlans.isUploading || uploadState.portfolioGallery.isUploading;
  const isRealEstateUploading = uploadState.realEstateCover.isUploading || uploadState.realEstateGallery.isUploading;
  const anyUploading = isPortfolioUploading || isRealEstateUploading;

  const getPortfolioProgress = () => uploadState.portfolioCover.progress || uploadState.portfolioPlans.progress || uploadState.portfolioGallery.progress;
  const getRealEstateProgress = () => uploadState.realEstateCover.progress || uploadState.realEstateGallery.progress;

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'portfolio' | 'realestate' | 'config' | 'backups' | 'ai_training'>('portfolio');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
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
  const [formData, setFormData] = useState<{
    title: string;
    category: string;
    image: string;
    location: string;
    year: string;
    description: string;
    gallery: string[];
    plans: string[];
    createdAt?: Timestamp | null;
  }>({
    title: '',
    category: 'architecture',
    image: '',
    location: '',
    year: new Date().getFullYear().toString(),
    description: '',
    gallery: [],
    plans: [],
    createdAt: null
  });

  const [realEstateFormData, setRealEstateFormData] = useState<Omit<RealEstateItem, 'id' | 'createdAt'>>({
    title: '',
    type: 'terrain',
    location: '',
    price: 0,
    surface: 0,
    image: '',
    features: [],
    gallery: []
  });
  const [reFeaturesText, setReFeaturesText] = useState('');

  const [adminAccessGranted, setAdminAccessGranted] = useState(false);
  const [adminPasscodeInput, setAdminPasscodeInput] = useState('');
  const [adminPasscodeError, setAdminPasscodeError] = useState(false);

  useEffect(() => {
    fetchItems();
  }, []);

  const saveBotConfig = async () => {
    setIsSavingBot(true);
    setError(null);
    setSuccess(null);
    try {
      await setDoc(doc(db, 'config', 'bot'), botConfig);
      setSuccess("Configuration IA sauvegardée avec succès");
    } catch (err: any) {
      console.error(err);
      setError("Erreur lors de la sauvegarde de l'IA");
    } finally {
      setIsSavingBot(false);
    }
  };

  const handleBotTrainingFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsSavingBot(true);
    setSuccess(null);
    setError(null);
    
    try {
      const results: { url: string, isPdf: boolean }[] = [];
      for (const file of Array.from(files)) {
         const url = await turboUploadFile(file, 'bot_training', file.name, undefined);
         results.push({ url, isPdf: file.type === 'application/pdf' });
      }

      for (const res of results) {
        if (res.isPdf) {
            const response = await fetch('/api/bot/analyze-pdf', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ pdfUrl: res.url })
            });
            if (!response.ok) throw new Error("Erreur lors de l'analyse du PDF");
            const data = await response.json();
            setSuccess(`PDF analysé : ${data.summary}`);
        }
      }

      setBotConfig(prev => ({
        ...prev,
        trainingFiles: [...prev.trainingFiles, ...results.map(r => r.url)]
      }));
      setSuccess(`Fichier(s) traité(s) avec succès.`);
    } catch (err: any) {
      setError("Erreur lors de l'upload ou l'analyse des fichiers d'entraînement : " + err.message);
    } finally {
      setIsSavingBot(false);
    }
  };

  const removeBotFile = (idx: number) => {
    setBotConfig(prev => ({
      ...prev,
      trainingFiles: prev.trainingFiles.filter((_, i) => i !== idx)
    }));
  };

  const fetchItems = async () => {
    try {
      setLoading(true);
      const qPortfolio = query(collection(db, 'portfolio'), orderBy('createdAt', 'desc'));
      const snapshotPortfolio = await getDocs(qPortfolio);
      const fetchedPortfolios = snapshotPortfolio.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as PortfolioItem[];
      setItems(fetchedPortfolios);

      const qRealEstate = query(collection(db, 'realestates'), orderBy('createdAt', 'desc'));
      const snapshotRealEstate = await getDocs(qRealEstate);
      const fetchedRealEstates = snapshotRealEstate.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as RealEstateItem[];
      setRealEstates(fetchedRealEstates);

      try {
        const botDoc = await getDoc(doc(db, 'config', 'bot'));
        if (botDoc.exists()) {
          setBotConfig(botDoc.data() as BotConfig);
        }
      } catch (e) {
        console.error("Bot config loading error:", e);
      }
    } catch (err) {
      console.error('Error fetching items:', err);
      setError('Erreur lors du chargement des données.');
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;

    updateUploadState('portfolioCover', true, `Importation de l'image de couverture...`);
    setError(null);
    try {
      const fileToUpload = await turboCompressImage(file, 0.82);
      
      const url = await turboUploadFile(
        fileToUpload,
        'portfolio/main',
        file.name,
        (progress) => {
          updateUploadState('portfolioCover', true, `Importation : ${Math.round(progress)}%`);
        }
      );
      
      setFormData(prev => ({ ...prev, image: url }));
      setSuccess("Image de couverture importée avec succès.");
    } catch (err: any) {
      console.error('Error uploading main image:', err);
      let specificError = err.message || "Erreur réseau ou fichier corrompu";
      if (err.code === 'storage/unauthorized') specificError = "Accès refusé - Vérifiez votre connexion.";
      if (err.code === 'storage/quota-exceeded') specificError = "Quota Firebase dépassé.";
      setError(`Erreur d'importation : ${specificError}`);
    } finally {
      updateUploadState('portfolioCover', false);
    }
  };

  const handleMultipleUpload = async (fileList: FileList | null, type: 'gallery' | 'plans') => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const stateKey = type === 'gallery' ? 'portfolioGallery' : 'portfolioPlans';
    updateUploadState(stateKey, true, `Préparation de ${files.length} fichier(s)...`);
    setError(null);
    
    try {
      updateUploadState(stateKey, true, `Traitement en cours...`);
      
      const uploadPromises = files.map(async (file, i) => {
        const fileToUpload = await turboCompressImage(file, 0.8);
        return await turboUploadFile(
          fileToUpload,
          `portfolio/${type}`,
          file.name,
          (progress) => {
            updateUploadState(stateKey, true, `Upload ${i + 1}/${files.length} : ${Math.round(progress)}%`);
          }
        );
      });
      
      const urls: string[] = await Promise.all(uploadPromises);
      
      setFormData(prev => ({
        ...prev,
        [type]: [...(prev[type] || []), ...urls]
      }));
      
      setSuccess(`${files.length} ${type === 'plans' ? 'plans' : 'images'} ajoutés avec succès.`);
    } catch (err: any) {
      console.error(`Error uploading ${type}:`, err);
      let specificError = err.message || "Erreur de connexion";
      if (err.code === 'storage/unauthorized') specificError = "Accès refusé";
      if (err.code === 'storage/quota-exceeded') specificError = "Quota dépassé";
      setError(`Erreur lors de l'upload des images pour ${type}. ${specificError}`);
    } finally {
      updateUploadState(type === 'gallery' ? 'portfolioGallery' : 'portfolioPlans', false);
    }
  };

  const removeArrayItem = (type: 'gallery' | 'plans', index: number) => {
    setFormData(prev => ({
      ...prev,
      [type]: prev[type].filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    try {
      const { ...dataToSave } = formData;
      // Clean up optional arrays to ensure they are always arrays
      dataToSave.plans = formData.plans || [];
      dataToSave.gallery = formData.gallery || [];

      if (editingId) {
        // Update
        const itemRef = doc(db, 'portfolio', editingId);
        const { createdAt, ...updateData } = dataToSave;
        await updateDoc(itemRef, {
          ...updateData,
          updatedAt: serverTimestamp()
        });
        setSuccess('Projet mis à jour avec succès !');
      } else {
        // Create
        await addDoc(collection(db, 'portfolio'), {
          ...dataToSave,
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
      description: item.description || '',
      gallery: item.gallery || [],
      plans: item.plans || [],
      createdAt: item.createdAt
    });
    setEditingId(item.id);
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Voulez-vous vraiment supprimer définitivement ce projet ? (Oui / Non)')) return false;

    try {
      await deleteDoc(doc(db, 'portfolio', id));
      setSuccess('Projet supprimé avec succès.');
      fetchItems();
      return true;
    } catch (err) {
      console.error('Error deleting project:', err);
      setError('Erreur lors de la suppression. Vérifiez vos permissions.');
      return false;
    }
  };

  const handleExportBackup = () => {
    try {
      const backupData = {
        portfolio: items,
        realestates: realEstates,
        config: config
      };
      
      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `madagascar-designer-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setSuccess('Sauvegarde complète exportée avec succès (Format JSON).');
    } catch (e) {
      setError('Erreur lors de la sauvegarde.');
    }
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!window.confirm("CRITIQUE : Cette action va écraser tous les projets, l'immobilier et la configuration actuels par ceux de la sauvegarde. Voulez-vous vraiment continuer ?")) {
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        setLoading(true);
        const data = JSON.parse(ev.target?.result as string);
        
        // 1. Restore Portfolio
        if (data.portfolio && Array.isArray(data.portfolio)) {
          const q = query(collection(db, 'portfolio'));
          const querySnapshot = await getDocs(q);
          const deletePromises = querySnapshot.docs.map(d => deleteDoc(d.ref));
          await Promise.all(deletePromises);

          for (const item of data.portfolio) {
            const { id, createdAt, updatedAt, ...rest } = item;
            await addDoc(collection(db, 'portfolio'), { ...rest, updatedAt: serverTimestamp() });
          }
        }

        // 2. Restore RealEstates
        if (data.realestates && Array.isArray(data.realestates)) {
          const qRe = query(collection(db, 'realestates'));
          const querySnapshotRe = await getDocs(qRe);
          const deletePromisesRe = querySnapshotRe.docs.map(d => deleteDoc(d.ref));
          await Promise.all(deletePromisesRe);

          for (const item of data.realestates) {
            const { id, createdAt, updatedAt, ...rest } = item;
            await addDoc(collection(db, 'realestates'), { ...rest, updatedAt: serverTimestamp() });
          }
        }

        // 3. Restore config
        if (data.config) {
          await setDoc(doc(db, 'config', 'site'), {
            ...data.config,
            updatedAt: serverTimestamp()
          });
        }
        
        await fetchItems();
        setSuccess('Restauration complète terminée avec succès ! Veuillez actualiser la page.');
      } catch (err) {
         console.error(err);
         setError("Erreur lors de la restauration. Le fichier de sauvegarde est probablement invalide.");
      } finally {
         setLoading(false);
         e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handleRealEstateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    try {
      const features = reFeaturesText.split('\n').filter(f => f.trim() !== '');
      const dataToSave = {
        ...realEstateFormData,
        features
      };

      if (editingId) {
        const itemRef = doc(db, 'realestates', editingId);
        await updateDoc(itemRef, {
          ...dataToSave,
          updatedAt: serverTimestamp()
        });
        setSuccess('Bien mis à jour avec succès !');
      } else {
        await addDoc(collection(db, 'realestates'), {
          ...dataToSave,
          createdAt: serverTimestamp()
        });
        setSuccess('Nouveau bien ajouté avec succès !');
      }
      
      resetRealEstateForm();
      fetchItems();
    } catch (err) {
      console.error('Error saving real estate:', err);
      setError('Erreur lors de l\'enregistrement du bien.');
    }
  };

  const handleRealEstateEdit = (item: RealEstateItem) => {
    setRealEstateFormData({
      title: item.title,
      type: item.type,
      location: item.location,
      price: item.price,
      surface: item.surface,
      image: item.image,
      features: item.features,
      gallery: item.gallery || []
    });
    setReFeaturesText(item.features.join('\n'));
    setEditingId(item.id);
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRealEstateDelete = async (id: string) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce bien ?')) {
      try {
        await deleteDoc(doc(db, 'realestates', id));
        fetchItems();
        setSuccess('Bien supprimé avec succès !');
      } catch (err) {
        console.error('Error deleting real estate:', err);
        setError('Erreur lors de la suppression.');
      }
    }
  };

  const handleRealEstateImageUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;

    updateUploadState('realEstateCover', true, "Compression en cours...");
    setError(null);
    try {
      const fileToUpload = await turboCompressImage(file, 0.82);
      
      const url = await turboUploadFile(
        fileToUpload,
        'portfolio/realestates',
        file.name,
        (progress) => {
          updateUploadState('realEstateCover', true, `Importation : ${Math.round(progress)}%`);
        }
      );
      
      setRealEstateFormData(prev => ({ ...prev, image: url }));
      setSuccess("Image de couverture importée avec succès !");
    } catch (err: any) {
      console.error('Error', err);
      let errMsg = err.message || "Erreur d'importation";
      if (err.code === 'storage/unauthorized') errMsg = "Accès refusé - Vérifiez vos droits/connexion";
      if (err.code === 'storage/quota-exceeded') errMsg = "Quota Firebase dépassé";
      setError(errMsg);
    } finally {
      updateUploadState('realEstateCover', false);
    }
  };

  const removeRealEstateArrayItem = (type: 'gallery', index: number) => {
    setRealEstateFormData(prev => {
      const arr = prev[type] ? [...prev[type]] : [];
      if (index >= 0 && index < arr.length) {
        arr.splice(index, 1);
      }
      return { ...prev, [type]: arr };
    });
  };

  const handleRealEstateMultipleUpload = async (fileList: FileList | null, type: 'gallery') => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    updateUploadState('realEstateGallery', true, `Préparation de ${files.length} fichier(s)...`);
    setError(null);
    
    try {
      updateUploadState('realEstateGallery', true, `Traitement en cours...`);
      const uploadPromises = files.map(async (file, i) => {
        const fileToUpload = await turboCompressImage(file, 0.82);
        return await turboUploadFile(
          fileToUpload,
          'portfolio/realestates_gallery',
          file.name,
          (progress) => {
            updateUploadState('realEstateGallery', true, `Upload ${i+1}/${files.length} : ${Math.round(progress)}%`);
          }
        );
      });
      
      const urls: string[] = await Promise.all(uploadPromises);
      
      setRealEstateFormData(prev => ({
        ...prev,
        [type]: [...(prev[type] || []), ...urls]
      }));
      setSuccess(`${files.length} photos ajoutées avec succès !`);
    } catch (err: any) {
      console.error('Error uploading multiple files:', err);
      let errMsg = err.message || "Erreur lors de l'importation";
      setError(errMsg);
    } finally {
      updateUploadState('realEstateGallery', false);
    }
  };


  const resetRealEstateForm = () => {
    setRealEstateFormData({
      title: '',
      type: 'terrain',
      location: '',
      price: 0,
      surface: 0,
      image: '',
      features: [],
      gallery: []
    });
    setReFeaturesText('');
    setEditingId(null);
    setIsEditing(false);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      category: 'architecture',
      image: '',
      location: '',
      year: new Date().getFullYear().toString(),
      description: '',
      gallery: [],
      plans: []
    });
    setEditingId(null);
    setIsEditing(false);
  };

  if (loading && items.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-12 h-12 animate-spin text-brand-green" />
          <p className="text-zinc-500 font-bold animate-pulse uppercase tracking-[0.2em] text-[10px]">Chargement du Dashboard...</p>
        </div>
      </div>
    );
  }

  if (!adminAccessGranted) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-6">
          <div className="bg-white rounded-[32px] md:rounded-[40px] p-8 sm:p-12 max-w-md w-full shadow-2xl text-center relative z-10 border border-zinc-100">
            <div className="w-20 h-20 bg-zinc-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <Lock size={32} className="text-zinc-800" />
            </div>
            <h3 className="text-2xl font-black text-zinc-900 tracking-tighter uppercase leading-tight mb-2">Zone Administrateur</h3>
            <p className="text-zinc-500 font-medium text-sm leading-relaxed mb-8">
              Veuillez saisir le code d'accès pour accéder au centre de contrôle.
            </p>
            <form onSubmit={(e) => {
              e.preventDefault();
              if (adminPasscodeInput === '2026YAH') {
                setAdminAccessGranted(true);
                setAdminPasscodeError(false);
              } else {
                setAdminPasscodeError(true);
              }
            }}>
              <input
                type="password"
                value={adminPasscodeInput}
                onChange={(e) => {
                  setAdminPasscodeInput(e.target.value);
                  if (adminPasscodeError) setAdminPasscodeError(false);
                }}
                className={`w-full text-center text-3xl tracking-[0.2em] font-black p-6 rounded-2xl border-2 mb-6 transition-all bg-zinc-50 focus:bg-white outline-none ${
                    adminPasscodeError 
                    ? 'border-red-500 text-red-500 bg-red-50 focus:border-red-500' 
                    : 'border-zinc-200 focus:border-zinc-800 text-zinc-900'
                }`}
                placeholder="•••••••"
                maxLength={10}
                autoFocus
              />
              {adminPasscodeError && (
                <p className="text-red-500 text-xs font-bold mb-6 uppercase tracking-widest animate-pulse">Code incorrect</p>
              )}
              <button
                type="submit"
                className="w-full h-16 bg-zinc-900 text-white rounded-[20px] font-black tracking-widest hover:bg-brand-green hover:text-brand-dark transition-all text-sm active:scale-95 flex items-center justify-center gap-3"
              >
                DÉVERROUILLER <ArrowRight size={18} />
              </button>
            </form>
          </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col lg:flex-row relative">
      {/* Mobile Toggle Bar */}
      <div className="lg:hidden bg-zinc-900 p-4 flex items-center justify-between sticky top-0 z-[60]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-brand-green rounded-lg flex items-center justify-center">
            <LayoutDashboard size={18} className="text-brand-dark" />
          </div>
          <span className="font-black text-white text-sm uppercase tracking-widest">Admin Panel</span>
        </div>
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="text-white p-2">
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Overlay for mobile menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden fixed inset-0 bg-brand-dark/60 backdrop-blur-sm z-40"
          />
        )}
      </AnimatePresence>

      {/* Modern Dashboard Sidebar as a Floating Glass Panel */}
      <aside className={`w-64 lg:w-72 bg-zinc-900 text-white flex flex-col fixed top-4 bottom-4 left-4 z-50 rounded-[35px] border border-white/5 shadow-2xl transition-transform duration-500 lg:translate-x-0 ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-[120%]'}`}>
        <div className="p-6 lg:p-8 flex-1 overflow-y-auto">
          <div className="flex items-center justify-between lg:block mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-brand-green rounded-xl flex items-center justify-center shadow-lg shadow-brand-green/20">
                <LayoutDashboard className="text-brand-dark w-5 h-5" />
              </div>
              <div>
                <h1 className="text-base font-black tracking-tight leading-none uppercase">Admin</h1>
                <p className="text-[9px] text-zinc-500 uppercase tracking-widest font-black mt-1">M.A Design</p>
              </div>
            </div>
            <button onClick={() => setMobileMenuOpen(false)} className="lg:hidden text-zinc-500 hover:text-white">
              <X size={20} />
            </button>
          </div>

          <nav className="space-y-1.5 flex-1">
            {[
              { id: 'portfolio', label: 'Portfolio', icon: ImageIcon },
              { id: 'realestate', label: 'Immobilier', icon: Map },
              { id: 'ai_training', label: 'Assistant IA', icon: Bot },
              { id: 'config', label: 'Menu & Config', icon: Settings },
              { id: 'backups', label: 'Sauvegardes', icon: History },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  setMobileMenuOpen(false);
                  resetForm();
                  resetRealEstateForm();
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold transition-all ${
                  activeTab === tab.id 
                    ? 'bg-brand-green text-brand-dark shadow-xl shadow-brand-green/20' 
                    : 'text-zinc-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <tab.icon size={16} />
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="mt-8 pt-6 border-t border-white/10">
            <button 
              onClick={handleMDModeToggle}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold transition-all ${
                isMDMode 
                  ? 'bg-brand-green/15 text-brand-green border border-brand-green/20 shadow-inner' 
                  : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Zap size={16} className={isMDMode ? 'fill-current' : ''} />
              Mode MD {isMDMode ? 'ACTIF' : 'OFF'}
            </button>
          </div>
        </div>

        <div className="p-6 lg:p-8 space-y-2 border-t border-white/10 shrink-0">
          <button 
            onClick={() => navigate('/')}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold text-zinc-400 hover:text-white hover:bg-white/5 transition-all"
          >
            <ArrowLeft size={16} />
            Voir le site
          </button>
          <button 
            onClick={() => auth.signOut()}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold text-red-400/80 hover:text-red-400 hover:bg-red-500/10 transition-all"
          >
            <LogOut size={16} />
            Quitter
          </button>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <main className="flex-1 lg:ml-80 p-6 md:p-8 lg:p-12 overflow-y-auto min-h-screen relative transition-all">
        <header className="mb-8 md:mb-12 flex flex-col sm:flex-row gap-6 justify-between items-start sm:items-end">
          <div>
            <div className="flex items-center gap-2 text-zinc-400 mb-2">
              <span className="text-[10px] font-black uppercase tracking-widest bg-zinc-100 px-2 py-0.5 rounded text-zinc-500">Workspace</span>
              <X size={10} className="rotate-45" />
              <span className="text-[10px] font-black uppercase tracking-widest text-brand-dark">{activeTab}</span>
            </div>
            <h2 className="text-xl md:text-2xl font-display font-bold text-zinc-800 tracking-wider uppercase mb-2">
              {activeTab === 'portfolio' ? 'Réalisations' : 
               activeTab === 'realestate' ? 'Immobilier' :
               activeTab === 'ai_training' ? 'Apprentissage IA' :
               activeTab === 'config' ? 'Optimisation Menu' : 'Sauvegardes'}
            </h2>
          </div>
          
          <div className="w-full sm:w-auto">
             {activeTab === 'portfolio' && (
               <div className="bg-white px-6 md:px-8 py-3 md:py-4 rounded-3xl md:rounded-[28px] border border-zinc-200 shadow-sm flex items-center justify-between sm:justify-start gap-8">
                 <div className="flex flex-col">
                   <span className="text-[10px] text-zinc-400 font-black uppercase tracking-widest leading-none mb-1.5 opacity-50">Total Projets</span>
                   <span className="text-3xl font-black text-zinc-900 leading-none">{items.length}</span>
                 </div>
                 <button onClick={fetchItems} className="p-3 bg-zinc-50 hover:bg-brand-green/20 rounded-2xl text-zinc-400 hover:text-brand-green transition-all" title="RAFRAÎCHIR">
                    <RotateCcw size={20} />
                 </button>
               </div>
             )}
          </div>
        </header>

        {/* Status Notifications */}
        <AnimatePresence>
          {error && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              className="mb-8 p-6 bg-red-50 border-l-4 border-red-500 rounded-2xl shadow-xl shadow-red-900/5 flex items-center gap-4 group"
            >
              <AlertCircle size={24} className="text-red-500" />
              <p className="font-bold text-red-700">{error}</p>
              <button onClick={() => setError(null)} className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity"><X size={18} /></button>
            </motion.div>
          )}
          {success && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              className="mb-8 p-6 bg-green-50 border-l-4 border-green-500 rounded-2xl shadow-xl shadow-green-900/5 flex items-center gap-4 group"
            >
              <CheckCircle size={24} className="text-green-500" />
              <p className="font-bold text-green-700">{success}</p>
              <button onClick={() => setSuccess(null)} className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity"><X size={18} /></button>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {activeTab === 'portfolio' && (
            <motion.div 
              key="portfolio" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 xl:grid-cols-12 gap-12"
            >
              {/* Creator Column */}
              <div className="xl:col-span-5 xl:sticky xl:top-8">
                <div className="bg-white rounded-[32px] md:rounded-[40px] border border-zinc-200/60 p-6 sm:p-8 md:p-10 shadow-2xl shadow-zinc-200/40">
                  <div className="flex items-center gap-4 mb-10">
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${editingId ? 'bg-amber-100 text-amber-600' : 'bg-brand-green/20 text-brand-green'}`}>
                      {editingId ? <Edit2 size={28} /> : <Plus size={28} />}
                    </div>
                    <h3 className="text-2xl font-black text-zinc-900 tracking-tighter uppercase leading-none">
                      {editingId ? 'Modifier l\'œuvre' : 'Nouveau Projet'}
                    </h3>
                  </div>
                  
                  <form onSubmit={handleSubmit} className="space-y-8">
                    <div className="space-y-6">
                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-zinc-400 mb-2.5">Nom de la réalisation</label>
                        <input 
                          type="text" required value={formData.title}
                          onChange={(e) => setFormData({...formData, title: e.target.value})}
                          className="w-full px-7 py-5 bg-zinc-50 border border-zinc-100 rounded-3xl focus:ring-8 focus:ring-brand-green/10 focus:border-brand-green outline-none transition-all font-bold text-xl"
                          placeholder="TITRE DU PROJET..."
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                          <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-zinc-400 mb-2.5">Secteur</label>
                          <select 
                            value={formData.category}
                            onChange={(e) => setFormData({...formData, category: e.target.value})}
                            className="w-full px-6 py-5 bg-zinc-50 border border-zinc-100 rounded-3xl focus:ring-8 focus:ring-brand-green/10 focus:border-brand-green outline-none transition-all font-black text-xs appearance-none"
                          >
                            {CATEGORIES.map(cat => (
                              <option key={cat.id} value={cat.id}>{cat.label}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-zinc-400 mb-2.5">Localité</label>
                          <input 
                            type="text" required value={formData.location}
                            onChange={(e) => setFormData({...formData, location: e.target.value})}
                            className="w-full px-6 py-5 bg-zinc-50 border border-zinc-100 rounded-3xl focus:ring-8 focus:ring-brand-green/10 focus:border-brand-green outline-none transition-all font-bold text-sm"
                            placeholder="VILLE, PAYS"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-zinc-400 mb-2.5">Description (Optionnel)</label>
                        <textarea 
                          value={formData.description}
                          onChange={(e) => setFormData({...formData, description: e.target.value})}
                          rows={4}
                          className="w-full px-6 py-5 bg-zinc-50 border border-zinc-100 rounded-3xl focus:ring-8 focus:ring-brand-green/10 focus:border-brand-green outline-none transition-all font-bold text-sm resize-none leading-relaxed"
                          placeholder="Détails du projet..."
                        />
                      </div>

                      <div className="bg-white border-2 border-dashed border-zinc-200 rounded-[35px] p-6 text-center mt-8">
                        <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-zinc-400 mb-4">Gestionnaire d'Importation</label>
                        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                          <DragDropUploader 
                            onFilesSelected={handleImageUpload} 
                            accept="image/*,.heic,.heif,.webp,.svg,.png,.jpg,.jpeg,.gif" 
                            disabled={uploadState.portfolioCover.isUploading}
                            className={`flex flex-col items-center gap-2 flex-1 sm:flex-none px-6 py-4 rounded-2xl border-2 transition-all ${uploadState.portfolioCover.isUploading ? 'opacity-50 cursor-not-allowed' : 'hover:border-brand-green hover:bg-brand-green/5 border-zinc-100 bg-zinc-50'}`}
                          >
                            {(isDragging) => (
                              <>
                                <ImageIcon size={24} className="text-brand-green" />
                                <span className="text-xs font-bold uppercase tracking-widest">Couverture (PDC)</span>
                                {isDragging && <span className="text-[10px] text-brand-green font-bold uppercase">Relâchez pour uploader</span>}
                              </>
                            )}
                          </DragDropUploader>

                          <DragDropUploader 
                            onFilesSelected={(files) => handleMultipleUpload(files, 'plans')} 
                            accept="image/*,.pdf,.heic,.heif,.webp,.svg,.png,.jpg,.jpeg,.gif,application/pdf" 
                            multiple 
                            disabled={uploadState.portfolioPlans.isUploading}
                            className={`flex flex-col items-center gap-2 flex-1 sm:flex-none px-6 py-4 rounded-2xl border-2 transition-all ${uploadState.portfolioPlans.isUploading ? 'opacity-50 cursor-not-allowed' : 'hover:border-blue-500 hover:bg-blue-500/5 border-zinc-100 bg-zinc-50'}`}
                          >
                            {(isDragging) => (
                              <>
                                <FileText size={24} className="text-blue-500" />
                                <span className="text-xs font-bold uppercase tracking-widest">Plans Techniques</span>
                                {isDragging && <span className="text-[10px] text-blue-500 font-bold uppercase">Relâchez pour uploader</span>}
                              </>
                            )}
                          </DragDropUploader>
                          
                          <DragDropUploader 
                            onFilesSelected={(files) => handleMultipleUpload(files, 'gallery')} 
                            accept="image/*,.heic,.heif,.webp,.svg,.png,.jpg,.jpeg,.gif" 
                            multiple 
                            disabled={uploadState.portfolioGallery.isUploading}
                            className={`flex flex-col items-center gap-2 flex-1 sm:flex-none px-6 py-4 rounded-2xl border-2 transition-all ${uploadState.portfolioGallery.isUploading ? 'opacity-50 cursor-not-allowed' : 'hover:border-orange-500 hover:bg-orange-500/5 border-zinc-100 bg-zinc-50'}`}
                          >
                            {(isDragging) => (
                              <>
                                <Layout size={24} className="text-orange-500" />
                                <span className="text-xs font-bold uppercase tracking-widest">Galerie Rendus</span>
                                {isDragging && <span className="text-[10px] text-orange-500 font-bold uppercase">Relâchez pour uploader</span>}
                              </>
                            )}
                          </DragDropUploader>
                        </div>
                      </div>

                      {formData.image && (
                        <div className="mt-4 aspect-video rounded-3xl overflow-hidden border border-zinc-100 bg-zinc-50 shadow-inner max-w-sm mx-auto">
                          <img src={formData.image || undefined} alt="Couverture" className="w-full h-full object-cover" />
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-8">
                        <div className="bg-zinc-50/50 border border-zinc-100 rounded-[35px] p-6 shadow-inner relative">
                          <div className="flex items-center justify-between mb-4 relative z-0">
                            <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400">Plans Techniques ({formData.plans?.length || 0})</span>
                          </div>
                          <div className="flex flex-wrap gap-2 relative z-0">
                             {(formData.plans || []).map((url, idx) => (
                               <div key={idx} className="relative group w-10 h-10 rounded-xl overflow-hidden border-2 border-white shadow-sm hover:shadow-xl transition-all bg-zinc-100 flex items-center justify-center">
                                 {url.toLowerCase().endsWith('.pdf') || url.includes('.pdf?') ? (
                                   <FileText size={20} className="text-zinc-400" />
                                 ) : (
                                   <img src={url || undefined} className="w-full h-full object-cover" />
                                 )}
                                 <button type="button" onClick={() => removeArrayItem('plans', idx)} className="absolute inset-0 bg-red-500/90 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                   <Trash2 size={14} />
                                 </button>
                               </div>
                             ))}
                          </div>
                        </div>

                        <div className="bg-zinc-50/50 border border-zinc-100 rounded-[35px] p-6 shadow-inner relative">
                          <div className="flex items-center justify-between mb-4 relative z-0">
                            <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400">Galerie Rendus ({formData.gallery?.length || 0})</span>
                          </div>
                          <div className="flex flex-wrap gap-2 relative z-0">
                             {(formData.gallery || []).map((url, idx) => (
                               <div key={idx} className="relative group w-10 h-10 rounded-xl overflow-hidden border-2 border-white shadow-sm hover:shadow-xl transition-all">
                                 <img src={url || undefined} className="w-full h-full object-cover" />
                                 <button type="button" onClick={() => removeArrayItem('gallery', idx)} className="absolute inset-0 bg-red-500/90 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                   <Trash2 size={14} />
                                 </button>
                               </div>
                             ))}
                          </div>
                        </div>
                      </div>
                    </div>

                      <div className="flex flex-col sm:flex-row gap-4 pt-4">
                        <button 
                          type="submit" disabled={isPortfolioUploading}
                          className="flex-1 bg-brand-dark text-white py-6 rounded-[35px] font-black tracking-[0.1em] hover:bg-brand-green hover:text-brand-dark transition-all flex items-center justify-center gap-3 shadow-2xl shadow-brand-dark/20 disabled:opacity-50 active:scale-95 disabled:cursor-not-allowed"
                        >
                          {isPortfolioUploading ? (
                            <>
                              <Loader2 size={24} className="animate-spin text-brand-green" />
                              <span className="animate-pulse truncate max-w-full px-2">{getPortfolioProgress() || 'IMPORTATION EN COURS...'}</span>
                            </>
                          ) : (
                            <>
                              <Save size={24} />
                              <span>{editingId ? 'ENREGISTRER' : 'AJOUTER AU PORTFOLIO'}</span>
                            </>
                          )}
                        </button>
                        {isEditing && (
                          <button 
                            type="button" onClick={resetForm}
                            className="px-8 py-6 bg-zinc-50 border border-zinc-100 rounded-[35px] text-zinc-400 font-bold hover:bg-zinc-100 transition-all active:scale-95"
                          >
                            STOP
                          </button>
                        )}
                      </div>
                  </form>
                </div>
              </div>

              {/* Explorer Column */}
              <div className="xl:col-span-7 space-y-8">
                {items.length === 0 ? (
                  <div className="bg-white rounded-[32px] md:rounded-[60px] p-12 sm:p-20 md:p-32 text-center border-4 border-dashed border-zinc-100">
                    <ImageIcon className="w-24 h-24 text-zinc-100 mx-auto mb-8" />
                    <h4 className="text-3xl font-black text-zinc-900 tracking-tighter">Votre portfolio est vierge</h4>
                    <p className="text-zinc-400 max-w-sm mx-auto mt-4 font-bold leading-relaxed sm:px-10">Capturez l'essence de vos travaux en ajoutant votre première réalisation maintenant.</p>
                  </div>
                ) : (
                  items.map((item) => (
                    <motion.div 
                      key={item.id} layout
                      className="bg-white rounded-[50px] p-6 flex flex-col md:flex-row gap-8 border border-zinc-100 hover:border-brand-green hover:shadow-4xl hover:shadow-brand-green/10 transition-all group relative overflow-hidden"
                    >
                      <div className="w-full md:w-72 h-56 rounded-[40px] overflow-hidden flex-shrink-0 relative cursor-pointer shadow-2xl">
                        <img src={item.image || undefined} alt={item.title} className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-125" />
                        <div className="absolute inset-0 bg-brand-dark/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all scale-90 group-hover:scale-100">
                           <button onClick={() => handleEdit(item)} className="bg-white text-brand-dark p-4 rounded-full shadow-2xl hover:bg-brand-green transition-colors">
                              <Edit2 size={24} />
                           </button>
                        </div>
                      </div>
                      
                      <div className="flex-1 py-4 flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-start mb-4">
                             <div>
                               <span className="text-[10px] font-black uppercase tracking-[0.25em] text-brand-green mb-1.5 block">
                                 {CATEGORIES.find(c => c.id === item.category)?.label}
                               </span>
                               <h3 className="text-4xl font-black text-zinc-900 tracking-tighter leading-none group-hover:text-brand-green transition-colors">{item.title}</h3>
                             </div>
                             <button onClick={() => handleDelete(item.id)} className="w-14 h-14 flex-shrink-0 bg-zinc-50 text-zinc-300 hover:bg-red-50 hover:text-red-500 rounded-3xl flex items-center justify-center transition-all shadow-sm"><Trash2 size={20} className="sm:w-6 sm:h-6" /></button>
                          </div>
                          <div className="flex items-center gap-6 mb-4">
                             <p className="text-xs text-zinc-500 font-black flex items-center gap-2 uppercase tracking-widest leading-none">
                                <History size={14} className="text-brand-green" />
                                {item.year}
                             </p>
                             <p className="text-xs text-zinc-500 font-black flex items-center gap-2 uppercase tracking-widest leading-none">
                                <Map size={14} className="text-brand-green" />
                                {item.location}
                             </p>
                          </div>
                          <p className="text-sm text-zinc-400 font-medium line-clamp-3 leading-relaxed max-w-lg mb-6">{item.description}</p>
                        </div>

                        <div className="flex items-center gap-8 pt-6 border-t border-zinc-50">
                           <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-2xl bg-zinc-100 flex items-center justify-center text-zinc-400">
                                <ImageIcon size={18} />
                              </div>
                              <div className="flex flex-col">
                                <span className="text-[10px] font-black text-zinc-900 uppercase tracking-widest leading-none">{(item.gallery?.length || 0)} Rendus</span>
                                <span className="text-[8px] text-zinc-300 font-bold uppercase tracking-widest mt-0.5">Visuels 3D</span>
                              </div>
                           </div>
                           <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-2xl bg-zinc-100 flex items-center justify-center text-zinc-400">
                                <Plus size={18} />
                              </div>
                              <div className="flex flex-col">
                                <span className="text-[10px] font-black text-zinc-900 uppercase tracking-widest leading-none">{(item.plans?.length || 0)} Plans</span>
                                <span className="text-[8px] text-zinc-300 font-bold uppercase tracking-widest mt-0.5">Technique</span>
                              </div>
                           </div>
                        </div>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'realestate' && (
            <motion.div 
              key="realestate" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 xl:grid-cols-12 gap-12"
            >
              {/* Creator Column */}
              <div className="xl:col-span-5 xl:sticky xl:top-8">
                <div className="bg-white rounded-[32px] md:rounded-[40px] border border-zinc-200/60 p-6 sm:p-8 md:p-10 shadow-2xl shadow-zinc-200/40">
                  <div className="flex items-center gap-4 mb-10">
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${editingId ? 'bg-amber-100 text-amber-600' : 'bg-brand-green/20 text-brand-green'}`}>
                      {editingId ? <Edit2 size={28} /> : <Plus size={28} />}
                    </div>
                    <h3 className="text-2xl font-black text-zinc-900 tracking-tighter uppercase leading-none">
                      {editingId ? 'Modifier le bien' : 'Nouveau Bien'}
                    </h3>
                  </div>
                  
                  <form onSubmit={handleRealEstateSubmit} className="space-y-8">
                    <div className="space-y-6">
                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-zinc-400 mb-2.5">Nom du Bien</label>
                        <input 
                          type="text" required value={realEstateFormData.title}
                          onChange={(e) => setRealEstateFormData({...realEstateFormData, title: e.target.value})}
                          className="w-full px-7 py-5 bg-zinc-50 border border-zinc-100 rounded-3xl focus:ring-8 focus:ring-brand-green/10 focus:border-brand-green outline-none transition-all font-bold text-xl"
                          placeholder="TITRE DU BIEN..."
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                          <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-zinc-400 mb-2.5">Type</label>
                          <select 
                            value={realEstateFormData.type}
                            onChange={(e) => setRealEstateFormData({...realEstateFormData, type: e.target.value})}
                            className="w-full px-6 py-5 bg-zinc-50 border border-zinc-100 rounded-3xl focus:ring-8 focus:ring-brand-green/10 focus:border-brand-green outline-none transition-all font-black text-xs appearance-none"
                          >
                            <option value="terrain">Terrain</option>
                            <option value="maison">Maison / Villa</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-zinc-400 mb-2.5">Localité</label>
                          <input 
                            type="text" required value={realEstateFormData.location}
                            onChange={(e) => setRealEstateFormData({...realEstateFormData, location: e.target.value})}
                            className="w-full px-6 py-5 bg-zinc-50 border border-zinc-100 rounded-3xl focus:ring-8 focus:ring-brand-green/10 focus:border-brand-green outline-none transition-all font-bold text-sm"
                            placeholder="VILLE, QUARTIER"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                          <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-zinc-400 mb-2.5">Prix (MGA)</label>
                          <input 
                            type="number" required value={realEstateFormData.price || ''}
                            onChange={(e) => setRealEstateFormData({...realEstateFormData, price: Number(e.target.value)})}
                            className="w-full px-6 py-5 bg-zinc-50 border border-zinc-100 rounded-3xl focus:ring-8 focus:ring-brand-green/10 focus:border-brand-green outline-none transition-all font-bold text-sm"
                            placeholder="Prix en Ariary..."
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-zinc-400 mb-2.5">Surface (m²)</label>
                          <input 
                            type="number" required value={realEstateFormData.surface || ''}
                            onChange={(e) => setRealEstateFormData({...realEstateFormData, surface: Number(e.target.value)})}
                            className="w-full px-6 py-5 bg-zinc-50 border border-zinc-100 rounded-3xl focus:ring-8 focus:ring-brand-green/10 focus:border-brand-green outline-none transition-all font-bold text-sm"
                            placeholder="Surface..."
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-zinc-400 mb-2.5">Image de couverture</label>
                        <div className="relative group">
                          {realEstateFormData.image ? (
                            <div className="relative rounded-3xl overflow-hidden shadow-lg border-4 border-white aspect-[16/9]">
                              <img src={realEstateFormData.image || undefined} alt="Preview" className="w-full h-full object-cover" />
                              <button
                                type="button"
                                onClick={() => setRealEstateFormData({...realEstateFormData, image: ''})}
                                className="absolute top-4 right-4 bg-red-500 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:scale-110"
                              >
                                <X size={20} />
                              </button>
                            </div>
                          ) : (
                            <DragDropUploader 
                              className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-3xl transition-colors bg-zinc-50 hover:bg-zinc-100 border-zinc-200"
                              onFilesSelected={handleRealEstateImageUpload}
                              accept="image/*,.heic,.heif,.webp,.svg,.png,.jpg,.jpeg,.gif"
                              disabled={uploadState.realEstateCover.isUploading}
                            >
                              {(isDragging) => (
                                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                  {uploadState.realEstateCover.isUploading ? (
                                    <Loader2 size={32} className="text-zinc-400 animate-spin mb-3" />
                                  ) : (
                                    <Upload size={32} className={isDragging ? 'text-brand-green mb-3' : 'text-zinc-400 mb-3'} />
                                  )}
                                  <p className={`text-sm font-bold ${isDragging ? 'text-brand-green uppercase' : 'text-zinc-500'}`}>
                                    {uploadState.realEstateCover.progress || (isDragging ? 'Relâchez pour uploader' : 'Glissez ou cliquez')}
                                  </p>
                                </div>
                              )}
                            </DragDropUploader>
                          )}
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-zinc-400 mb-2.5">Caractéristiques (1 par ligne)</label>
                        <textarea 
                          rows={4}
                          value={reFeaturesText}
                          onChange={(e) => setReFeaturesText(e.target.value)}
                          className="w-full px-6 py-5 bg-zinc-50 border border-zinc-100 rounded-3xl focus:ring-8 focus:ring-brand-green/10 focus:border-brand-green outline-none transition-all font-bold text-sm resize-none"
                          placeholder="Vue imprenable&#10;Accès facile&#10;Titre foncier"
                        />
                      </div>

                      <div className="bg-white border-2 border-dashed border-zinc-200 rounded-[35px] p-6 text-center mt-8">
                        <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-zinc-400 mb-4">Galerie Photos</label>
                        <div className="flex justify-center items-center">
                          <DragDropUploader 
                            onFilesSelected={(files) => handleRealEstateMultipleUpload(files, 'gallery')} 
                            accept="image/*,.heic,.heif,.webp,.svg,.png,.jpg,.jpeg,.gif" 
                            multiple 
                            disabled={uploadState.realEstateGallery.isUploading}
                            className={`flex flex-col items-center gap-2 flex-1 sm:flex-none px-6 py-4 rounded-2xl border-2 transition-all ${uploadState.realEstateGallery.isUploading ? 'opacity-50 cursor-not-allowed' : 'hover:border-orange-500 hover:bg-orange-500/5 border-zinc-100 bg-zinc-50'}`}
                          >
                            {(isDragging) => (
                              <>
                                <Layout size={24} className="text-orange-500" />
                                <span className="text-xs font-bold uppercase tracking-widest">Ajouter des photos</span>
                                {isDragging && <span className="text-[10px] text-orange-500 font-bold uppercase">Relâchez pour uploader</span>}
                              </>
                            )}
                          </DragDropUploader>
                        </div>
                      </div>

                      {(realEstateFormData.gallery && realEstateFormData.gallery.length > 0) && (
                        <div>
                           <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-zinc-400 mb-3 flex items-center justify-between">
                             Galerie ({realEstateFormData.gallery?.length || 0})
                           </label>
                           <div className="grid grid-cols-3 gap-2">
                             {(realEstateFormData.gallery || []).map((url, idx) => (
                               <div key={idx} className="relative aspect-square rounded-2xl overflow-hidden group shadow-md border-2 border-white">
                                 <img src={url || undefined} alt={`Gallery ${idx}`} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                                 <button type="button" onClick={() => removeRealEstateArrayItem('gallery', idx)} className="absolute inset-0 bg-red-500/90 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                   <Trash2 size={24} />
                                 </button>
                               </div>
                             ))}
                           </div>
                        </div>
                      )}

                    </div>

                    <div className="flex flex-col sm:flex-row gap-4 pt-4">
                      <button 
                        type="submit" 
                        disabled={isRealEstateUploading || !realEstateFormData.title || !realEstateFormData.image}
                        className="flex-1 bg-brand-dark text-white rounded-2xl py-5 font-bold flex items-center justify-center gap-3 hover:bg-zinc-800 transition-colors disabled:opacity-50"
                      >
                         <Save size={20} />
                         {editingId ? 'Valider les modifications' : 'Publier ce bien'}
                      </button>
                      {editingId && (
                        <button 
                          type="button" onClick={resetRealEstateForm}
                          className="px-8 bg-zinc-100 text-zinc-500 rounded-2xl font-bold flex items-center justify-center hover:bg-zinc-200 transition-all uppercase text-[11px] tracking-wider"
                        >
                          Annuler
                        </button>
                      )}
                    </div>
                  </form>
                </div>
              </div>

              {/* Real Estates List Column */}
              <div className="xl:col-span-7 space-y-4">
                {realEstates.length === 0 && !loading ? (
                  <div className="bg-white/50 border border-zinc-200/50 border-dashed rounded-[32px] md:rounded-[40px] p-10 sm:p-20 flex flex-col items-center justify-center text-center">
                    <div className="w-24 h-24 bg-zinc-100 rounded-full flex items-center justify-center mb-6">
                      <Map size={48} className="text-zinc-300" />
                    </div>
                    <h3 className="text-2xl font-black text-zinc-400 uppercase tracking-widest">Aucun bien en vitrine</h3>
                  </div>
                ) : (
                  realEstates.map((item) => (
                    <motion.div 
                      key={item.id} layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                      className="bg-white rounded-[32px] p-4 md:pr-8 border border-zinc-100 shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 group flex flex-col md:flex-row items-start md:items-center gap-6"
                    >
                      <img src={item.image || undefined} alt={item.title} className="w-full md:w-48 h-48 md:h-32 object-cover rounded-[24px] shadow-sm transform group-hover:scale-105 transition-transform" />
                      <div className="flex-1 w-full py-2">
                        <div className="flex items-center gap-3 mb-2">
                          <span className="px-3 py-1 bg-zinc-100 text-zinc-500 rounded-lg text-[9px] font-black uppercase tracking-widest">
                             {item.type}
                          </span>
                          <span className="text-xs font-bold text-zinc-400">{item.location}</span>
                        </div>
                        <h4 className="text-xl font-black text-brand-dark leading-tight">{item.title}</h4>
                        <p className="text-sm font-bold text-brand-green mt-1">{item.price.toLocaleString()} Ar / {item.surface} m²</p>
                      </div>
                      <div className="flex items-center w-full md:w-auto justify-end gap-2">
                        <button 
                          onClick={() => handleRealEstateEdit(item)}
                          className="w-12 h-12 rounded-2xl bg-zinc-50 text-brand-dark flex items-center justify-center hover:bg-brand-green transition-all"
                        >
                          <Edit2 size={18} />
                        </button>
                        <button 
                          onClick={() => handleRealEstateDelete(item.id)}
                          className="w-12 h-12 rounded-2xl bg-zinc-50 text-red-500 flex items-center justify-center hover:bg-red-500 hover:text-white transition-all"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'ai_training' && (
            <motion.div 
              key="ai_training" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-12"
            >
              <div className="lg:col-span-8">
                <div className="bg-white rounded-[32px] md:rounded-[40px] p-8 md:p-12 shadow-2xl border border-zinc-100">
                  <div className="flex items-center gap-4 mb-10">
                    <div className="w-16 h-16 bg-blue-50 text-blue-500 rounded-[20px] flex items-center justify-center">
                      <Bot size={32} />
                    </div>
                    <div>
                      <h3 className="text-3xl font-black text-zinc-900 tracking-tighter uppercase mb-2">Comportement de l'Assistant IA</h3>
                      <p className="text-zinc-400 font-bold max-w-lg">
                        Personnalisez de façon poussée le système IA : instructions globales, contexte et connaissances.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-zinc-400 mb-4">Prompt Système & Connaissances</label>
                      <textarea
                        value={botConfig.instructions}
                        onChange={(e) => setBotConfig({ ...botConfig, instructions: e.target.value })}
                        className="w-full bg-zinc-50 border-2 border-zinc-100 rounded-3xl p-6 font-bold text-zinc-700 h-64 focus:border-brand-green focus:bg-white transition-all outline-none resize-none"
                        placeholder="Ex: Réponds toujours de façon très courte au début. Propose des boutons de réponse..."
                      />
                    </div>
                  </div>

                  <div className="mt-8 flex justify-end">
                    <button
                      onClick={saveBotConfig}
                      disabled={isSavingBot}
                      className="bg-brand-dark cursor-pointer text-brand-green font-black tracking-widest uppercase px-8 py-5 rounded-[24px] hover:bg-brand-green hover:text-brand-dark transition-all disabled:opacity-50"
                    >
                      {isSavingBot ? 'Sauvegarde...' : 'Appliquer Configuration IA'}
                    </button>
                  </div>
                </div>

                <div className="bg-white rounded-[32px] md:rounded-[40px] p-8 md:p-12 shadow-2xl border border-zinc-100 flex flex-col mt-8">
                  <h3 className="text-2xl font-black text-zinc-900 tracking-tighter uppercase mb-4">Module d'Auto-Apprentissage</h3>
                  <p className="text-zinc-400 font-bold mb-6 text-sm">
                    Discutez directement avec l'IA pour lui apprendre de nouveaux concepts, règles, ou valider ses architectures.
                    Commencez votre message par "Mémorise : " ou "Règle : " pour forcer l'ajout au Prompt Système.
                  </p>
                  
                  <div className="flex-1 bg-zinc-50 border-2 border-zinc-100 rounded-3xl p-6 overflow-y-auto mb-6 max-h-[400px] h-full custom-scrollbar space-y-4">
                    {trainingChat.length === 0 ? (
                      <p className="text-zinc-400 text-center uppercase tracking-widest text-xs font-bold mt-10">Aucun historique d'apprentissage pour cette session.</p>
                    ) : (
                      trainingChat.map((msg, i) => (
                        <div key={i} className={`flex gap-3 max-w-[85%] ${msg.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}>
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${msg.role === 'user' ? 'bg-brand-green/20' : 'bg-brand-dark'}`}>
                            {msg.role === 'user' ? <span className="text-[10px] font-bold text-brand-green">AD</span> : <Bot size={16} className="text-brand-green" />}
                          </div>
                          <div className={`p-4 rounded-2xl text-xs font-medium leading-relaxed ${msg.role === 'user' ? 'bg-brand-green text-brand-dark rounded-tr-none' : 'bg-white text-zinc-700 shadow-sm border border-zinc-100 rounded-tl-none'}`}>
                            {msg.text}
                          </div>
                        </div>
                      ))
                    )}
                    {isTrainingThinking && (
                      <div className="flex gap-3 max-w-[85%] mr-auto">
                        <div className="w-8 h-8 rounded-lg bg-brand-dark flex items-center justify-center shrink-0">
                          <Bot size={16} className="text-brand-green" />
                        </div>
                        <div className="p-4 rounded-2xl bg-white shadow-sm border border-zinc-100 rounded-tl-none flex items-center">
                          <Loader2 className="w-4 h-4 animate-spin text-brand-green" />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="relative">
                    <input
                      type="text"
                      value={trainingInput}
                      onChange={(e) => setTrainingInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleTrainingSend(); }}
                      placeholder="Ex: Mémorise cette règle :..."
                      className="w-full bg-zinc-50 border-2 border-zinc-100 rounded-[24px] px-6 py-4 pr-16 font-bold text-zinc-800 focus:border-brand-green focus:bg-white transition-all outline-none"
                    />
                    <button
                      onClick={handleTrainingSend}
                      disabled={isTrainingThinking || !trainingInput.trim()}
                      className="absolute right-2 top-2 bottom-2 aspect-square flex items-center justify-center bg-brand-dark text-brand-green rounded-xl hover:bg-brand-green hover:text-brand-dark transition-all disabled:opacity-50"
                    >
                      <ArrowRight size={20} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4 space-y-8">
                <div className="bg-brand-dark rounded-[32px] md:rounded-[40px] p-8 sm:p-10 shadow-2xl text-white relative overflow-hidden">
                  <div className="absolute -top-20 -right-20 w-64 h-64 bg-white/5 rounded-full blur-3xl"></div>
                  <div className="relative z-10 space-y-8">
                    <div>
                      <h3 className="text-2xl font-black tracking-tighter uppercase mb-4 text-brand-green">Base de Connaissance</h3>
                      <p className="text-zinc-400 font-bold mb-6 text-sm">
                        Importez vos plans (PDF, JPG, PNG) et documents. L'Assistant IA analysera ces fichiers pour formuler des réponses avancées.
                      </p>
                      
                      <DragDropUploader 
                        onFilesSelected={handleBotTrainingFiles} 
                        accept=".pdf,.png,.jpg,.jpeg,.webp,.dwg" 
                        multiple 
                        disabled={isSavingBot}
                        className={`flex flex-col items-center justify-center p-8 border-2 border-dashed border-white/20 rounded-3xl hover:border-brand-green transition-all cursor-pointer bg-white/5`}
                      >
                        {() => (
                          <>
                            <Upload size={32} className="text-white/50 mb-4" />
                            <span className="text-xs font-bold uppercase tracking-widest text-center text-white/50">Glisser les fichiers d'entraînement ici</span>
                          </>
                        )}
                      </DragDropUploader>
                    </div>

                    {botConfig.trainingFiles && botConfig.trainingFiles.length > 0 && (
                       <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                         {botConfig.trainingFiles.map((url, idx) => (
                           <div key={idx} className="bg-white/10 p-3 rounded-2xl flex items-center justify-between gap-4">
                             <div className="flex-1 min-w-0 flex items-center gap-3">
                               {url.endsWith('.pdf') ? <FileText size={20} className="text-brand-green shrink-0" /> : <ImageIcon size={20} className="text-brand-green shrink-0" />}
                               <p className="text-xs text-white/70 truncate">{url.split('/').pop()?.substring(0,25)}...</p>
                             </div>
                             <button onClick={() => removeBotFile(idx)} className="text-red-400 hover:text-red-300 p-2 shrink-0">
                               <Trash2 size={16} />
                             </button>
                           </div>
                         ))}
                       </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'config' && (
            <motion.div 
              key="config" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-12"
            >
              <div className="lg:col-span-8">
                <div className="bg-white rounded-[32px] md:rounded-[40px] border border-zinc-200 p-6 sm:p-8 md:p-12 shadow-xl">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-6 mb-8 md:mb-12">
                    <div>
                      <h3 className="text-3xl font-black text-brand-dark tracking-tighter uppercase leading-none mb-2">Structure du Menu</h3>
                      <p className="text-zinc-400 font-bold text-sm">Gérez l'ordre et la visibilité des sections publiques.</p>
                    </div>
                    <button
                      onClick={saveConfig} disabled={isSaving}
                      className="bg-brand-dark text-brand-green w-full sm:w-auto px-6 sm:px-10 py-4 sm:py-5 rounded-[24px] font-black tracking-widest text-[10px] flex items-center justify-center gap-3 hover:bg-brand-green hover:text-brand-dark transition-all disabled:opacity-50 shadow-2xl shadow-black/10 active:scale-95"
                    >
                      {isSaving ? <Loader2 className="animate-spin" size={16} /> : <Zap size={16} />}
                      PUBLIER LA CONFIG
                    </button>
                  </div>

                  <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                    <SortableContext items={config.pages.map(p => p.id)} strategy={verticalListSortingStrategy}>
                      <div className="space-y-4">
                        {config.pages.map((page) => (
                          <SortablePageItem key={page.id} page={page} onToggle={updatePageVisibility} />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>
                </div>
              </div>

              <div className="lg:col-span-4 space-y-8">
                <div className="bg-brand-green rounded-[32px] md:rounded-[40px] p-6 sm:p-8 md:p-12 shadow-2xl shadow-brand-green/20">
                  <div className="w-16 h-16 bg-brand-dark text-brand-green rounded-3xl flex items-center justify-center mb-8 shadow-xl">
                    <Edit2 size={32} />
                  </div>
                  <h3 className="text-2xl font-black text-brand-dark tracking-tighter uppercase leading-tight mb-4">Edition Visuelle (MD)</h3>
                  <p className="text-brand-dark/70 font-bold text-sm leading-relaxed mb-10">
                    L'optimisation "M.A Design" permet de modifier les images directement sur l'interface utilisateur. Pas besoin de passer par ici pour chaque changement visuel.
                  </p>
                  <button
                    onClick={handleMDModeToggle}
                    className={`w-full py-6 rounded-[28px] font-black tracking-widest text-xs transition-all flex items-center justify-center gap-3 ${
                      isMDMode 
                        ? 'bg-brand-dark text-white' 
                        : 'bg-white/40 text-brand-dark hover:bg-white/60'
                    }`}
                  >
                    {isMDMode ? <CheckCircle size={20} /> : <Lock size={20} />}
                    {isMDMode ? 'MODE MD ACTIF' : 'ACTIVER MODE MD'}
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'backups' && (
            <motion.div 
              key="backups" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-12"
            >
              <div className="bg-white rounded-[32px] md:rounded-[50px] p-6 sm:p-8 md:p-12 border border-zinc-100 shadow-2xl shadow-zinc-200/50">
                <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-3xl flex items-center justify-center mb-8 md:mb-10 shadow-xl shadow-blue-500/10">
                  <Download size={36} />
                </div>
                <h3 className="text-3xl font-black text-zinc-900 tracking-tighter uppercase leading-none mb-4">Exporter ARCHIVE</h3>
                <p className="text-zinc-500 font-bold mb-10 leading-relaxed text-sm">
                  Protégez vos données. Génère un fichier sécurisé (.json) contenant l'intégralité du portfolio et des réglages actuels.
                </p>
                <button
                  onClick={handleExportBackup}
                  className="w-full h-20 flex items-center justify-center gap-4 bg-zinc-900 text-white rounded-[32px] font-black tracking-widest text-[10px] hover:bg-brand-green hover:text-brand-dark transition-all shadow-2xl active:scale-95"
                >
                  <Save size={20} />
                  GÉNÉRER LE FICHIER DE SAUVEGARDE
                </button>
              </div>

              <div className="bg-white rounded-[32px] md:rounded-[50px] p-6 sm:p-8 md:p-12 border border-zinc-100 shadow-2xl shadow-zinc-200/50">
                <div className="w-20 h-20 bg-red-50 text-red-500 rounded-3xl flex items-center justify-center mb-8 md:mb-10 shadow-xl shadow-red-500/10">
                  <Upload size={36} />
                </div>
                <h3 className="text-3xl font-black text-red-900 tracking-tighter uppercase leading-none mb-4">Restaurer PROJET</h3>
                <p className="text-zinc-500 font-bold mb-10 leading-relaxed text-sm">
                  <span className="text-red-500 font-black tracking-[0.2em]">DANGER :</span> Cette action écrase toutes les données locales par celles de l'archive importée.
                </p>
                <label className="w-full h-20 flex items-center justify-center gap-4 bg-red-50 border-4 border-dashed border-red-200 text-red-500 rounded-[32px] font-black tracking-widest text-[10px] hover:bg-red-100 transition-all cursor-pointer active:scale-95">
                  <ArrowUp size={20} />
                  CHOISIR UN FICHIER JSON
                  <input type="file" accept=".json" className="hidden" onChange={handleImportBackup} />
                </label>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Passcode Modal Modern */}
        <AnimatePresence>
          {showPasscodeModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 sm:p-24 overflow-hidden">
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={() => setShowPasscodeModal(false)}
                className="absolute inset-0 bg-brand-dark/95 backdrop-blur-2xl" 
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 40 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 40 }}
                className="bg-white rounded-[32px] md:rounded-[60px] p-8 sm:p-12 md:p-20 max-w-2xl w-full shadow-6xl text-center relative z-10"
              >
                <div className="w-20 md:w-24 h-20 md:h-24 bg-brand-green/10 rounded-2xl md:rounded-3xl flex items-center justify-center mx-auto mb-8 md:mb-10 text-brand-green animate-bounce-slow shadow-inner">
                  <Lock size={40} className="md:w-12 md:h-12" />
                </div>
                <h3 className="text-3xl md:text-5xl font-black text-brand-dark mb-4 tracking-tighter uppercase">Code de Sécurité</h3>
                <p className="text-zinc-400 mb-8 md:mb-12 font-bold text-sm md:text-lg leading-relaxed">
                  L'accès au <span className="text-brand-green">Mode Modification</span> requiert <br className="hidden md:block" />une authentification manuelle.
                </p>
                
                <form onSubmit={validatePasscode} className="space-y-6 md:space-y-8 max-w-sm mx-auto">
                  <div className="relative">
                    <input
                      type="password" autoFocus value={passcode}
                      onChange={(e) => { setPasscode(e.target.value); setPasscodeError(false); }}
                      className={`w-full bg-zinc-50 border-4 rounded-[28px] md:rounded-[40px] px-6 py-6 md:px-10 md:py-8 text-center text-3xl md:text-5xl tracking-[0.3em] sm:tracking-[0.5em] font-black focus:outline-none transition-all shadow-inner ${
                        passcodeError ? 'border-red-500 ring-20 ring-red-500/10' : 'border-zinc-100 focus:ring-24 focus:ring-brand-green/10 focus:border-brand-green'
                      }`}
                      placeholder="••••"
                    />
                    {passcodeError && (
                      <motion.p 
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                        className="text-red-500 text-[10px] font-black uppercase tracking-[0.3em] mt-6 bg-red-50 py-2 rounded-full"
                      >
                        Code de sécurité invalide
                      </motion.p>
                    )}
                  </div>
                  <div className="flex flex-col gap-4 pt-10">
                    <button
                      type="submit"
                      className="w-full h-24 bg-brand-dark text-white rounded-[40px] font-black tracking-widest hover:bg-brand-green hover:text-brand-dark transition-all text-xl shadow-2xl active:scale-95 group"
                    >
                      DÉVERROUILLER
                    </button>
                    <button
                      type="button" onClick={() => setShowPasscodeModal(false)}
                      className="text-zinc-400 font-black tracking-widest text-[10px] hover:text-brand-dark transition-colors py-4 uppercase"
                    >
                      Annuler l'accès
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

export default Admin;
