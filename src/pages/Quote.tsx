import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FileText, Calculator, Download, Send, CheckCircle2, ArrowRight, Building2, Map as MapIcon, Ruler, TreePine, Palette, Home as HomeIcon, LogIn, MessageSquare } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { db, auth, signInWithPopup, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../App';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const projectTypes = [
  { id: 'maison', label: 'Maison Individuelle', icon: HomeIcon, basePrice: 1500000 },
  { id: 'terrain', label: 'Aménagement Terrain', icon: MapIcon, basePrice: 500000 },
  { id: 'urbain', label: 'Aménagement Urbain', icon: Building2, basePrice: 2000000 },
  { id: 'paysage', label: 'Paysagisme', icon: TreePine, basePrice: 800000 },
  { id: '3d', label: 'Modélisation 3D seule', icon: Palette, basePrice: 300000 },
];

const options = [
  { id: 'plan', label: 'Plans Techniques', price: 200000 },
  { id: '3d_render', label: 'Rendus 3D Photoréalistes', price: 500000 },
  { id: 'suivi', label: 'Suivi de Chantier', price: 1000000 },
  { id: 'permis', label: 'Dépôt Permis de Construire', price: 300000 },
];

export default function Quote() {
  const { user, isAuthReady } = useAuth();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    projectType: '',
    surface: 100,
    complexity: 'standard',
    selectedOptions: [] as string[],
    name: '',
    email: '',
    phone: '',
    message: ''
  });
  const [totalPrice, setTotalPrice] = useState(0);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        name: user.displayName || '',
        email: user.email || ''
      }));
    }
  }, [user]);

  useEffect(() => {
    const base = projectTypes.find(p => p.id === formData.projectType)?.basePrice || 0;
    const complexityMultiplier = formData.complexity === 'premium' ? 1.5 : formData.complexity === 'luxe' ? 2.5 : 1;
    const optionsTotal = formData.selectedOptions.reduce((acc, optId) => {
      const opt = options.find(o => o.id === optId);
      return acc + (opt?.price || 0);
    }, 0);

    const total = (base * formData.surface * complexityMultiplier) + optionsTotal;
    setTotalPrice(total);
  }, [formData]);

  const handleOptionToggle = (id: string) => {
    setFormData(prev => ({
      ...prev,
      selectedOptions: prev.selectedOptions.includes(id)
        ? prev.selectedOptions.filter(o => o !== id)
        : [...prev.selectedOptions, id]
    }));
  };

  const generatePDF = () => {
    const doc = new jsPDF();
    const date = new Date().toLocaleDateString('fr-FR');
    
    doc.setFillColor(26, 26, 26);
    doc.rect(0, 0, 210, 40, 'F');
    doc.setTextColor(164, 198, 57);
    doc.setFontSize(22);
    doc.text('MADAGASCAR DESIGNER', 20, 25);
    doc.setFontSize(10);
    doc.text('VOTRE RÊVE EN RÉALITÉ', 20, 32);
    
    doc.setTextColor(26, 26, 26);
    doc.setFontSize(16);
    doc.text('DEVIS ESTIMATIF', 20, 60);
    doc.setFontSize(10);
    doc.text(`Date: ${date}`, 150, 60);
    
    doc.text(`Client: ${formData.name}`, 20, 75);
    doc.text(`Email: ${formData.email}`, 20, 82);
    doc.text(`Projet: ${projectTypes.find(p => p.id === formData.projectType)?.label}`, 20, 89);
    doc.text(`Surface: ${formData.surface} m2`, 20, 96);
    doc.text(`Complexité: ${formData.complexity}`, 20, 103);
    
    doc.text('Options sélectionnées:', 20, 115);
    formData.selectedOptions.forEach((optId, i) => {
      const opt = options.find(o => o.id === optId);
      doc.text(`- ${opt?.label}`, 30, 122 + (i * 7));
    });
    
    doc.setFontSize(14);
    doc.text(`TOTAL ESTIMÉ: ${totalPrice.toLocaleString()} Ar`, 20, 180);
    
    doc.setFontSize(8);
    doc.text('Ce devis est une estimation basée sur les informations fournies.', 20, 200);
    doc.text('Un devis définitif sera établi après étude approfondie de votre projet.', 20, 205);
    
    doc.save(`Devis_MadaDesigner_${formData.name.replace(/\s/g, '_')}.pdf`);
  };

  const sendToWhatsApp = () => {
    const message = `
*Nouveau Devis Généré*
----------------------
*Client:* ${formData.name}
*Email:* ${formData.email}
*Téléphone:* ${formData.phone}
*Projet:* ${projectTypes.find(p => p.id === formData.projectType)?.label}
*Surface:* ${formData.surface} m²
*Complexité:* ${formData.complexity}
*Prix Estimé:* ${totalPrice.toLocaleString()} Ar
----------------------
_Envoyé depuis MadaDesigner_
    `.trim();
    
    const encodedMessage = encodeURIComponent(message);
    window.open(`https://wa.me/261340499999?text=${encodedMessage}`, '_blank');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    const path = 'quotes';
    try {
      const quoteData = {
        userId: user?.uid || null,
        projectType: formData.projectType,
        surface: formData.surface,
        complexity: formData.complexity,
        selectedOptions: formData.selectedOptions,
        totalPrice: totalPrice,
        status: 'pending',
        createdAt: serverTimestamp(),
        clientInfo: {
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          message: formData.message
        }
      };

      await addDoc(collection(db, path), quoteData);

      // Send email notification
      try {
        await fetch('/api/send-quote-email', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ quoteData }),
        });
      } catch (emailError) {
        console.error("Failed to send email notification:", emailError);
        // We don't fail the whole process if email fails
      }

      // Send WhatsApp notification
      try {
        await fetch('/api/send-quote-whatsapp', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ quoteData }),
        });
      } catch (whatsappError) {
        console.error("Failed to send WhatsApp notification:", whatsappError);
      }

      setIsSubmitted(true);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  return (
    <div className="pt-32 pb-24 px-4 md:px-6 bg-brand-light min-h-screen">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-16 md:mb-24" id="quote-hero">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="text-4xl md:text-7xl font-display font-bold text-brand-dark mb-8">Générateur de <span className="text-brand-green">Devis Intelligent</span></h1>
            <p className="text-gray-600 max-w-2xl mx-auto text-lg md:text-xl">Obtenez une estimation instantanée pour votre projet architectural ou immobilier en quelques clics.</p>
          </motion.div>
        </div>

        {!user && isAuthReady && step === 3 && (
          <div className="mb-12 bg-brand-dark rounded-3xl p-8 md:p-10 text-white flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex items-center gap-6">
              <div className="w-16 h-16 bg-brand-green/20 rounded-2xl flex items-center justify-center shrink-0">
                <LogIn className="text-brand-green" size={32} />
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Connectez-vous pour sauvegarder</h3>
                <p className="text-sm text-gray-400">Suivez vos devis et projets dans votre espace client.</p>
              </div>
            </div>
            <button
              onClick={handleLogin}
              className="w-full md:w-auto bg-brand-green text-brand-dark px-10 py-4 rounded-full font-bold text-sm hover:bg-white transition-all"
            >
              Se connecter avec Google
            </button>
          </div>
        )}

        <div className="bg-white rounded-[40px] shadow-2xl overflow-hidden border border-black/5">
          <div className="bg-brand-dark p-6 md:p-8 flex items-center justify-between">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-4">
                <div className={cn(
                  "w-12 h-12 rounded-2xl flex items-center justify-center font-bold transition-all text-lg",
                  step >= i ? "bg-brand-green text-brand-dark" : "bg-white/10 text-white/40"
                )}>
                  {i}
                </div>
                <span className={cn(
                  "hidden md:block text-sm font-bold uppercase tracking-widest",
                  step >= i ? "text-white" : "text-white/20"
                )}>
                  {i === 1 ? "Projet" : i === 2 ? "Détails" : "Contact"}
                </span>
                {i < 3 && <div className="hidden md:block w-16 h-px bg-white/10 mx-4" />}
              </div>
            ))}
          </div>

          <div className="p-8 md:p-16">
            {!isSubmitted ? (
              <form onSubmit={handleSubmit}>
                <AnimatePresence mode="wait">
                  {step === 1 && (
                    <motion.div
                      key="step1"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-8"
                    >
                      <h3 className="text-2xl font-display font-bold text-brand-dark">Quel type de projet envisagez-vous ?</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {projectTypes.map((type) => (
                          <button
                            key={type.id}
                            type="button"
                            onClick={() => setFormData({ ...formData, projectType: type.id })}
                            className={cn(
                              "p-6 rounded-3xl border-2 text-left transition-all group",
                              formData.projectType === type.id 
                                ? "border-brand-green bg-brand-green/5" 
                                : "border-black/5 hover:border-brand-green/30"
                            )}
                          >
                            <type.icon size={32} className={cn(
                              "mb-4 transition-colors",
                              formData.projectType === type.id ? "text-brand-green" : "text-gray-400 group-hover:text-brand-green"
                            )} />
                            <span className="block font-bold text-brand-dark">{type.label}</span>
                          </button>
                        ))}
                      </div>
                      <div className="flex justify-end pt-8">
                        <button
                          type="button"
                          disabled={!formData.projectType}
                          onClick={() => setStep(2)}
                          className="bg-brand-dark text-white px-10 py-4 rounded-full font-bold hover:bg-brand-green hover:text-brand-dark transition-all flex items-center gap-2 disabled:opacity-50"
                        >
                          Suivant <ArrowRight size={20} />
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {step === 2 && (
                    <motion.div
                      key="step2"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-10"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                        <div className="space-y-6">
                          <label className="block text-sm font-bold uppercase tracking-widest text-gray-500">Surface estimée (m²)</label>
                          <input
                            type="range"
                            min="10"
                            max="2000"
                            step="10"
                            value={formData.surface}
                            onChange={(e) => setFormData({ ...formData, surface: parseInt(e.target.value) })}
                            className="w-full h-2 bg-brand-light rounded-lg appearance-none cursor-pointer accent-brand-green"
                          />
                          <div className="flex justify-between items-center bg-brand-light p-4 rounded-2xl border border-black/5">
                            <span className="text-3xl font-display font-bold text-brand-dark">{formData.surface}</span>
                            <span className="text-gray-400 font-bold">m²</span>
                          </div>
                        </div>

                        <div className="space-y-6">
                          <label className="block text-sm font-bold uppercase tracking-widest text-gray-500">Niveau de complexité</label>
                          <div className="flex gap-2">
                            {['standard', 'premium', 'luxe'].map((level) => (
                              <button
                                key={level}
                                type="button"
                                onClick={() => setFormData({ ...formData, complexity: level })}
                                className={cn(
                                  "flex-1 py-3 rounded-xl font-bold text-sm capitalize transition-all",
                                  formData.complexity === level 
                                    ? "bg-brand-dark text-white" 
                                    : "bg-brand-light text-gray-500 hover:bg-brand-green/10"
                                )}
                              >
                                {level}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-6">
                        <label className="block text-sm font-bold uppercase tracking-widest text-gray-500">Options additionnelles</label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {options.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => handleOptionToggle(opt.id)}
                              className={cn(
                                "flex items-center justify-between p-4 rounded-2xl border-2 transition-all",
                                formData.selectedOptions.includes(opt.id)
                                  ? "border-brand-green bg-brand-green/5"
                                  : "border-black/5 hover:border-brand-green/20"
                              )}
                            >
                              <span className="font-bold text-brand-dark text-sm">{opt.label}</span>
                              <div className={cn(
                                "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
                                formData.selectedOptions.includes(opt.id) ? "bg-brand-green border-brand-green" : "border-gray-300"
                              )}>
                                {formData.selectedOptions.includes(opt.id) && <CheckCircle2 size={14} className="text-brand-dark" />}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex justify-between pt-8">
                        <button
                          type="button"
                          onClick={() => setStep(1)}
                          className="text-brand-dark font-bold hover:text-brand-green transition-colors"
                        >
                          Retour
                        </button>
                        <button
                          type="button"
                          onClick={() => setStep(3)}
                          className="bg-brand-dark text-white px-10 py-4 rounded-full font-bold hover:bg-brand-green hover:text-brand-dark transition-all flex items-center gap-2"
                        >
                          Suivant <ArrowRight size={20} />
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {step === 3 && (
                    <motion.div
                      key="step3"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-8"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Nom complet</label>
                          <input
                            required
                            type="text"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className="w-full bg-brand-light border border-black/5 rounded-2xl p-4 focus:outline-none focus:ring-2 focus:ring-brand-green/50"
                            placeholder="Jean Dupont"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Email</label>
                          <input
                            required
                            type="email"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            className="w-full bg-brand-light border border-black/5 rounded-2xl p-4 focus:outline-none focus:ring-2 focus:ring-brand-green/50"
                            placeholder="jean@example.com"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Téléphone</label>
                          <input
                            required
                            type="tel"
                            value={formData.phone}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                            className="w-full bg-brand-light border border-black/5 rounded-2xl p-4 focus:outline-none focus:ring-2 focus:ring-brand-green/50"
                            placeholder="+261 34 00 000 00"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Message (Optionnel)</label>
                          <textarea
                            value={formData.message}
                            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                            className="w-full bg-brand-light border border-black/5 rounded-2xl p-4 focus:outline-none focus:ring-2 focus:ring-brand-green/50 h-[58px]"
                            placeholder="Détails de votre projet..."
                          />
                        </div>
                      </div>

                      <div className="bg-brand-dark rounded-3xl p-8 text-white flex flex-col md:flex-row items-center justify-between gap-8">
                        <div>
                          <span className="text-brand-green text-xs font-bold uppercase tracking-widest mb-2 block">Estimation Totale</span>
                          <div className="flex items-baseline gap-2">
                            <span className="text-4xl md:text-5xl font-display font-bold">{totalPrice.toLocaleString()}</span>
                            <span className="text-brand-green font-bold">Ar</span>
                          </div>
                        </div>
                        <button
                          type="submit"
                          disabled={isSaving}
                          className="w-full md:w-auto bg-brand-green text-brand-dark px-10 py-4 rounded-full font-bold text-lg hover:bg-white transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                          {isSaving ? "Enregistrement..." : "Générer mon devis"} <Calculator size={20} />
                        </button>
                      </div>

                      <div className="flex justify-start">
                        <button
                          type="button"
                          onClick={() => setStep(2)}
                          className="text-brand-dark font-bold hover:text-brand-green transition-colors"
                        >
                          Retour
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </form>
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-12"
              >
                <div className="w-24 h-24 bg-brand-green/20 rounded-full flex items-center justify-center mx-auto mb-8">
                  <CheckCircle2 size={48} className="text-brand-green" />
                </div>
                <h2 className="text-3xl font-display font-bold text-brand-dark mb-4">Devis généré avec succès !</h2>
                <p className="text-gray-600 mb-10 max-w-md mx-auto">Votre estimation est prête. Vous pouvez la télécharger en PDF ou l'envoyer directement à notre équipe pour étude.</p>
                
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                  <button
                    onClick={generatePDF}
                    className="w-full sm:w-auto bg-brand-dark text-white px-10 py-4 rounded-full font-bold flex items-center justify-center gap-2 hover:bg-brand-green hover:text-brand-dark transition-all"
                  >
                    Télécharger PDF <Download size={20} />
                  </button>
                  <button
                    onClick={sendToWhatsApp}
                    className="w-full sm:w-auto bg-[#25D366] text-white px-10 py-4 rounded-full font-bold flex items-center justify-center gap-2 hover:scale-105 transition-all"
                  >
                    Envoyer via WhatsApp <MessageSquare size={20} />
                  </button>
                  <button
                    onClick={() => setIsSubmitted(false)}
                    className="w-full sm:w-auto border-2 border-brand-dark text-brand-dark px-10 py-4 rounded-full font-bold hover:bg-brand-dark hover:text-white transition-all"
                  >
                    Nouveau devis
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
