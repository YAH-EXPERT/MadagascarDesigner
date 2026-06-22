import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Layout, Maximize2, Layers, Download, Loader2 } from 'lucide-react';
import { jsPDF } from "jspdf";

interface Facade {
  id: string;
  name: string;
  description: string;
  imageUrl?: string;
  isSvg?: boolean;
  svgContent?: string;
}

interface PlanViewerProps {
  title: string;
  facades: Facade[];
  technicalSpecs?: string[];
}

export const PlanViewer: React.FC<PlanViewerProps> = ({ title, facades, technicalSpecs }) => {
  const [activeFacade, setActiveFacade] = useState(facades[0]);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  const loadImage = (url: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "Anonymous";
      img.onload = () => resolve(img);
      img.onerror = (e) => reject(e);
      // For images from picsum or unknown sources, fetching directly might block canvas due to CORS. 
      // But we will try to proxy or load them.
      img.src = url;
    });
  };

  const generatePDF = async () => {
    if (isGeneratingPDF) return;
    setIsGeneratingPDF(true);
    try {
      const doc = new jsPDF({
        orientation: "landscape",
        unit: "pt",
        format: "a4"
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      // Title Page
      doc.setFillColor(18, 18, 18);
      doc.rect(0, 0, pageWidth, pageHeight, 'F');
      
      doc.setTextColor(212, 175, 55); // Brand Gold
      doc.setFontSize(28);
      doc.text("MADAGASCAR DESIGNER", pageWidth / 2, pageHeight / 2 - 20, { align: "center" });
      
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(18);
      doc.text(title.toUpperCase(), pageWidth / 2, pageHeight / 2 + 20, { align: "center" });

      if (technicalSpecs && technicalSpecs.length > 0) {
        doc.setFontSize(12);
        doc.setTextColor(150, 150, 150);
        let y = pageHeight / 2 + 60;
        technicalSpecs.forEach(spec => {
          doc.text(`- ${spec}`, pageWidth / 2, y, { align: "center" });
          y += 20;
        });
      }

      // Add Facades
      for (let i = 0; i < facades.length; i++) {
        doc.addPage();
        doc.setFillColor(24, 24, 24);
        doc.rect(0, 0, pageWidth, pageHeight, 'F');
        
        const facade = facades[i];
        
        doc.setTextColor(212, 175, 55);
        doc.setFontSize(16);
        doc.text(facade.name.toUpperCase(), 40, 40);
        
        doc.setTextColor(200, 200, 200);
        doc.setFontSize(12);
        doc.text(facade.description, 40, 60, { maxWidth: pageWidth - 80 });

        try {
          const img = await loadImage(facade.imageUrl);
          
          // calculate aspect ratio
          const imgRatio = img.width / img.height;
          const maxW = pageWidth - 80;
          const maxH = pageHeight - 100;
          
          let drawW = maxW;
          let drawH = drawW / imgRatio;
          
          if (drawH > maxH) {
            drawH = maxH;
            drawW = drawH * imgRatio;
          }
          
          // center image
          const x = (pageWidth - drawW) / 2;
          const y = 80 + (maxH - drawH) / 2;
          
          // We have to draw the image to a canvas first to get dataURL
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            const dataUrl = canvas.toDataURL('image/jpeg');
            doc.addImage(dataUrl, 'JPEG', x, y, drawW, drawH);
          }
        } catch (err) {
          console.warn("Could not load image for PDF:", facade.imageUrl);
          doc.setTextColor(255, 0, 0);
          doc.text("[Image indisponible - Erreur de sécurité CORS]", 40, 100);
        }
      }

      doc.save(`Permis_Construire_${title.replace(/\s+/g, '_')}.pdf`);
    } catch (error) {
      console.error("PDF Generation failed:", error);
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  return (
    <div className="bg-brand-dark rounded-2xl overflow-hidden shadow-2xl border border-brand-green/20 my-4 transform-gpu">
      <div className="p-4 border-b border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layout className="text-brand-green" size={18} />
          <h4 className="text-white font-bold text-xs uppercase tracking-widest truncate max-w-[200px] sm:max-w-[300px]">{title}</h4>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={generatePDF}
            disabled={isGeneratingPDF}
            className="flex items-center gap-1.5 bg-brand-green/10 hover:bg-brand-green/20 text-brand-green px-3 py-1 rounded text-[10px] font-bold uppercase transition-colors"
          >
            {isGeneratingPDF ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
            <span className="hidden sm:inline">PDF Permis</span>
          </button>
        </div>
      </div>

      <div className="relative aspect-video bg-black/40 overflow-hidden flex items-center justify-center">
        {activeFacade.isSvg && activeFacade.svgContent ? (
          <motion.div
            key={`svg-${activeFacade.id}`}
            initial={{ opacity: 0, filter: 'blur(5px)', scale: 1.05 }}
            animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="w-full h-full p-4 flex items-center justify-center bg-zinc-900"
            dangerouslySetInnerHTML={{ __html: activeFacade.svgContent }}
          />
        ) : (
          <motion.img
            key={`img-${activeFacade.id}`}
            initial={{ opacity: 0, filter: 'blur(5px)', scale: 1.05 }}
            animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            src={activeFacade.imageUrl || undefined}
            alt={activeFacade.name}
            className="w-full h-full object-cover opacity-80"
            referrerPolicy="no-referrer"
          />
        )}
        <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md p-3 rounded-xl border border-white/10 pointer-events-none">
          <p className="text-brand-green font-bold text-[10px] uppercase tracking-tighter mb-1">{activeFacade.name}</p>
          <p className="text-white/60 text-[8px] leading-tight max-w-[150px]">{activeFacade.description}</p>
        </div>
        
        <button className="absolute bottom-4 right-4 w-8 h-8 bg-brand-green text-brand-dark rounded-full flex items-center justify-center hover:scale-110 transition-transform">
          <Maximize2 size={16} />
        </button>
      </div>

      <div className="p-3 grid grid-cols-4 gap-2 bg-brand-light/5">
        {facades.map((f) => (
          <button
            key={f.id}
            onClick={() => setActiveFacade(f)}
            className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${
              activeFacade.id === f.id ? 'border-brand-green scale-95 opacity-100' : 'border-transparent opacity-40 hover:opacity-100'
            }`}
          >
            {f.isSvg && f.svgContent ? (
               <div className="w-full h-full bg-zinc-800 flex items-center justify-center p-2" dangerouslySetInnerHTML={{ __html: f.svgContent }} />
            ) : (
               <img src={f.imageUrl || undefined} alt={f.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            )}
            <div className="absolute inset-0 bg-black/20" />
            <span className="absolute bottom-1 left-1 text-[6px] text-white font-bold uppercase truncate w-[calc(100%-8px)] drop-shadow-md">
              {f.name}
            </span>
          </button>
        ))}
      </div>

      {technicalSpecs && (
        <div className="p-4 bg-black/30 border-t border-white/5">
          <div className="flex items-center gap-2 mb-3">
            <Layers className="text-brand-green" size={14} />
            <span className="text-white font-bold text-[10px] uppercase tracking-widest">Specs Deep Learning</span>
          </div>
          <div className="grid grid-cols-2 gap-y-2 gap-x-4">
            {technicalSpecs.map((spec, i) => (
              <div key={i} className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-brand-green mt-1 flex-shrink-0" />
                <span className="text-white/50 text-[9px] leading-tight">{spec}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
