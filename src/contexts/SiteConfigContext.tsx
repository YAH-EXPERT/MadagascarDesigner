import React, { createContext, useContext, useEffect, useState } from 'react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';

export interface PageConfig {
  id: string;
  name: string;
  path: string;
  visible: boolean;
  order: number;
}

export interface ImageOverride {
  url: string;
  fit: 'cover' | 'contain' | 'fill';
  zoom: number;
  position: { x: number; y: number };
}

interface SiteConfig {
  pages: PageConfig[];
  imageOverrides: Record<string, ImageOverride>;
}

interface SiteConfigContextType {
  config: SiteConfig;
  isMDMode: boolean;
  setMDMode: (active: boolean, code?: string) => boolean;
  updatePageVisibility: (pageId: string, visible: boolean) => void;
  updatePageOrder: (pages: PageConfig[]) => void;
  updateImageOverride: (imageId: string, override: ImageOverride | null) => void;
  saveConfig: () => Promise<void>;
  isSaving: boolean;
  appLanguage: string;
  setAppLanguage: (lang: string) => void;
}

const DEFAULT_PAGES: PageConfig[] = [
  { id: 'home', name: 'Accueil', path: '/', visible: true, order: 0 },
  { id: 'services', name: 'Services', path: '/services', visible: true, order: 1 },
  { id: 'portfolio', name: 'Projets', path: '/portfolio', visible: true, order: 2 },
  { id: 'immobilier', name: 'Immobilier', path: '/immobilier', visible: true, order: 3 },
  { id: 'contact', name: 'Contact', path: '/contact', visible: true, order: 4 },
  { id: 'architecture', name: 'Architecture Clé en Main', path: '/architecture-cle-en-main', visible: true, order: 5 },
];

const SiteConfigContext = createContext<SiteConfigContextType | null>(null);

export const useSiteConfig = () => {
  const context = useContext(SiteConfigContext);
  if (!context) throw new Error('useSiteConfig must be used within SiteConfigProvider');
  return context;
};

export const SiteConfigProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [config, setConfig] = useState<SiteConfig>({ pages: DEFAULT_PAGES, imageOverrides: {} });
  const [isMDMode, setIsMDMode] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [lastActivity, setLastActivity] = useState(Date.now());
  const [appLanguage, setAppLanguage] = useState<string>('fr');

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'config', 'site'), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data() as SiteConfig;
        // Merge with default pages to handle new pages added in code
        const mergedPages = DEFAULT_PAGES.map(defaultPage => {
          const savedPage = data.pages?.find(p => p.id === defaultPage.id);
          return savedPage ? { ...defaultPage, ...savedPage } : defaultPage;
        }).sort((a, b) => a.order - b.order);
        
        setConfig({
          pages: mergedPages,
          imageOverrides: data.imageOverrides || {}
        });
      }
    }, (error) => {
      // Silently fail if doc doesn't exist yet, it will be created on first save
      if (error.code !== 'permission-denied') {
        handleFirestoreError(error, OperationType.GET, 'config/site');
      }
    });

    return () => unsub();
  }, []);

  // Auto-deactivation after 10 mins of inactivity
  useEffect(() => {
    if (!isMDMode) return;

    const interval = setInterval(() => {
      if (Date.now() - lastActivity > 10 * 60 * 1000) {
        setIsMDMode(false);
      }
    }, 60000);

    const updateActivity = () => setLastActivity(Date.now());
    window.addEventListener('mousemove', updateActivity);
    window.addEventListener('keydown', updateActivity);

    return () => {
      clearInterval(interval);
      window.removeEventListener('mousemove', updateActivity);
      window.removeEventListener('keydown', updateActivity);
    };
  }, [isMDMode, lastActivity]);

  const setMDMode = (active: boolean, code?: string) => {
    if (active) {
      if (code === '2026YAH') {
        setIsMDMode(true);
        setLastActivity(Date.now());
        return true;
      }
      return false;
    }
    setIsMDMode(false);
    return true;
  };

  const updatePageVisibility = (pageId: string, visible: boolean) => {
    setConfig(prev => ({
      ...prev,
      pages: prev.pages.map(p => p.id === pageId ? { ...p, visible } : p)
    }));
  };

  const updatePageOrder = (pages: PageConfig[]) => {
    setConfig(prev => ({
      ...prev,
      pages: pages.map((p, i) => ({ ...p, order: i }))
    }));
  };

  const updateImageOverride = (imageId: string, override: ImageOverride | null) => {
    setConfig(prev => {
      const newOverrides = { ...prev.imageOverrides };
      if (override) {
        newOverrides[imageId] = override;
      } else {
        delete newOverrides[imageId];
      }
      return { ...prev, imageOverrides: newOverrides };
    });
  };

  const saveConfig = async () => {
    setIsSaving(true);
    try {
      await setDoc(doc(db, 'config', 'site'), {
        ...config,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'config/site');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SiteConfigContext.Provider value={{
      config,
      isMDMode,
      setMDMode,
      updatePageVisibility,
      updatePageOrder,
      updateImageOverride,
      saveConfig,
      isSaving,
      appLanguage,
      setAppLanguage
    }}>
      {children}
    </SiteConfigContext.Provider>
  );
};
