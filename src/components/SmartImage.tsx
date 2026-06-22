import React, { useState, useRef } from 'react';
import { useSiteConfig, ImageOverride } from '../contexts/SiteConfigContext';
import { motion, AnimatePresence } from 'motion/react';
import { Edit2, Trash2, Save, X, Upload, Plus, Replace } from 'lucide-react';
import { turboCompressImage, turboUploadFile } from '../utils/turboUpload';

interface SmartImageProps {
  id: string;
  src: string;
  alt: string;
  className?: string;
  referrerPolicy?: React.HTMLAttributeReferrerPolicy;
}

export const SmartImage: React.FC<SmartImageProps> = ({ id, src, alt, className, referrerPolicy = "no-referrer" }) => {
  const { isMDMode, config, updateImageOverride, saveConfig } = useSiteConfig();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const override = config.imageOverrides[id];
  const currentSrc = override?.url || src;
  const currentFit = override?.fit || 'cover';
  const currentZoom = override?.zoom || 1;
  const currentPosition = override?.position || { x: 50, y: 50 };

  const [tempOverride, setTempOverride] = useState<ImageOverride>(override || {
    url: src,
    fit: 'cover',
    zoom: 1,
    position: { x: 50, y: 50 }
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const fileToUpload = await turboCompressImage(file, 0.85);
      const url = await turboUploadFile(fileToUpload, 'images', `${id}_${file.name}`);
      setTempOverride(prev => ({ ...prev, url }));
      setIsEditing(true);
      setMenuOpen(false);
    } catch (error) {
      console.error("Erreur lors de l'upload:", error);
      alert("Erreur lors de l'upload de l'image.");
    } finally {
      setIsUploading(false);
    }
  };

  if (!isMDMode) {
    return (
      <img
        src={currentSrc || undefined}
        alt={alt}
        className={className}
        style={{
          objectFit: currentFit as any,
          objectPosition: `${currentPosition.x}% ${currentPosition.y}%`,
          transform: `scale(${currentZoom})`,
        }}
        referrerPolicy={referrerPolicy}
      />
    );
  }

  return (
    <div className={`relative group cursor-pointer ${className}`}>
      <div className="w-full h-full overflow-hidden rounded-[inherit]">
        <img
          src={currentSrc || undefined}
          alt={alt}
          className="w-full h-full"
          style={{
            objectFit: currentFit as any,
            objectPosition: `${currentPosition.x}% ${currentPosition.y}%`,
            transform: `scale(${currentZoom})`,
          }}
          referrerPolicy={referrerPolicy}
          onClick={() => setMenuOpen(!menuOpen)}
        />
      </div>
      
      <div className="absolute inset-0 bg-brand-green/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center border-2 border-brand-green border-dashed rounded-[inherit] z-10" onClick={() => setMenuOpen(!menuOpen)}>
        <div className="bg-white p-2 rounded-full shadow-lg text-brand-dark">
          <Edit2 size={20} />
        </div>
      </div>

      {menuOpen && (
        <div className="absolute top-full right-0 mt-2 bg-white rounded-xl shadow-xl z-50 p-2 min-w-[160px] border border-gray-100">
          <button onClick={() => { setIsEditing(true); setMenuOpen(false); }} className="w-full text-left px-4 py-2 hover:bg-gray-50 rounded-lg flex items-center gap-2 text-sm font-bold text-brand-dark">
            <Replace size={16} /> Remplacer
          </button>
          <button onClick={() => { fileInputRef.current?.click(); }} className="w-full text-left px-4 py-2 hover:bg-gray-50 rounded-lg flex items-center gap-2 text-sm font-bold text-brand-dark">
            <Plus size={16} /> Ajouter
          </button>
          <button onClick={async () => { updateImageOverride(id, null); await saveConfig(); setMenuOpen(false); }} className="w-full text-left px-4 py-2 hover:bg-red-50 rounded-lg flex items-center gap-2 text-sm font-bold text-red-600">
            <Trash2 size={16} /> Supprimer
          </button>
        </div>
      )}

      <input type="file" ref={fileInputRef} className="hidden" accept="image/*,.heic,.heif,.webp,.svg,.png,.jpg,.jpeg,.gif" onChange={handleFileUpload} />

      <AnimatePresence>
        {isEditing && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-brand-dark/80 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white rounded-[32px] p-8 max-w-2xl w-full shadow-2xl overflow-y-auto max-h-[90vh]"
            >
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-2xl font-display font-bold text-brand-dark">Édition d'image</h3>
                <button onClick={() => setIsEditing(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                  <X size={24} />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">URL de l'image</label>
                    <input 
                      type="text" 
                      value={tempOverride.url}
                      onChange={(e) => setTempOverride({ ...tempOverride, url: e.target.value })}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green/50"
                    />
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-2 w-full bg-gray-100 text-brand-dark py-2 rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-gray-200 transition-all flex items-center justify-center gap-2"
                    >
                      <Upload size={14} /> Choisir un fichier
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Ajustement (Fit)</label>
                    <div className="flex gap-2">
                      {['cover', 'contain', 'fill'].map((fit) => (
                        <button
                          key={fit}
                          onClick={() => setTempOverride({ ...tempOverride, fit: fit as any })}
                          className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all ${
                            tempOverride.fit === fit ? 'bg-brand-dark text-white' : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
                          }`}
                        >
                          {fit}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Zoom ({tempOverride.zoom.toFixed(1)}x)</label>
                    <input 
                      type="range" 
                      min="1" 
                      max="3" 
                      step="0.1"
                      value={tempOverride.zoom}
                      onChange={(e) => setTempOverride({ ...tempOverride, zoom: parseFloat(e.target.value) })}
                      className="w-full accent-brand-green"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Position X ({tempOverride.position.x}%)</label>
                    <input 
                      type="range" 
                      min="0" 
                      max="100"
                      value={tempOverride.position.x}
                      onChange={(e) => setTempOverride({ ...tempOverride, position: { ...tempOverride.position, x: parseInt(e.target.value) } })}
                      className="w-full accent-brand-green"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Position Y ({tempOverride.position.y}%)</label>
                    <input 
                      type="range" 
                      min="0" 
                      max="100"
                      value={tempOverride.position.y}
                      onChange={(e) => setTempOverride({ ...tempOverride, position: { ...tempOverride.position, y: parseInt(e.target.value) } })}
                      className="w-full accent-brand-green"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="block text-xs font-bold uppercase tracking-widest text-gray-400">Aperçu</label>
                  <div className="aspect-video rounded-2xl overflow-hidden border border-gray-200 bg-gray-50 relative">
                    <img
                      src={tempOverride.url || undefined}
                      alt="Preview"
                      className="w-full h-full"
                      style={{
                        objectFit: tempOverride.fit as any,
                        objectPosition: `${tempOverride.position.x}% ${tempOverride.position.y}%`,
                        transform: `scale(${tempOverride.zoom})`,
                      }}
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="flex gap-4 pt-4">
                    <button
                      onClick={async () => {
                        updateImageOverride(id, tempOverride);
                        await saveConfig();
                        setIsEditing(false);
                      }}
                      className="flex-1 bg-brand-green text-brand-dark py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-brand-dark hover:text-white transition-all"
                    >
                      <Save size={18} /> Appliquer
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
