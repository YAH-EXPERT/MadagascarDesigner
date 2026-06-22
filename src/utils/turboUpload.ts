import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage } from '../firebase';

export const turboCompressImage = async (file: File, quality = 0.8): Promise<Blob | File> => {
  return new Promise((resolve, reject) => {
    // Seuls les formats d'images classiques sont supportés par le canvas
    if (!file.type.startsWith('image/') || file.type.includes('svg') || file.type.includes('gif')) {
        return resolve(file);
    }
    
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
            const canvas = document.createElement('canvas');
            
            // Dimensions max (Turbo Optimization)
            const MAX_WIDTH = 1920;
            const MAX_HEIGHT = 1920;
            let width = img.width;
            let height = img.height;

            if (width > height) {
                if (width > MAX_WIDTH) {
                    height *= MAX_WIDTH / width;
                    width = MAX_WIDTH;
                }
            } else {
                if (height > MAX_HEIGHT) {
                    width *= MAX_HEIGHT / height;
                    height = MAX_HEIGHT;
                }
            }
            
            canvas.width = width;
            canvas.height = height;
            
            const ctx = canvas.getContext('2d');
            if (!ctx) {
               return resolve(file);
            }
            
            ctx.drawImage(img, 0, 0, width, height);
            
            const targetType = 'image/webp'; 
            
            canvas.toBlob((blob) => {
                 if (blob) {
                     // Retourne le nouveau blob formaté proprement (webp)
                     resolve(blob);
                 } else {
                     resolve(file);
                 }
            }, targetType, quality);
        };
        img.onerror = (e) => reject(new Error("Erreur de décodage de l'image"));
    };
    reader.onerror = (e) => reject(new Error("Erreur de lecture du fichier"));
  });
};

export const turboUploadFile = async (
    file: File | Blob, 
    path: string, 
    originalFileName?: string,
    onProgress?: (progress: number) => void
): Promise<string> => {
  const safeFileName = (originalFileName || 'file').replace(/[^a-zA-Z0-9.\-_]/g, '');
  const uniqueName = Date.now() + '_' + Math.random().toString(36).substring(7) + '_' + safeFileName;
  
  try {
    // Étape 1 : Tenter l'upload via Firebase Storage
    return await new Promise((resolve, reject) => {
      let contentType = 'application/octet-stream';
      if (file instanceof File) {
          contentType = file.type || (safeFileName.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream');
      } else {
          contentType = 'image/webp';
      }
      
      const fileRef = ref(storage, `${path}/${uniqueName}`);
      const uploadTask = uploadBytesResumable(fileRef, file, { contentType });
      
      // Sécurité anti-blocage (si Firebase bloque à 0% sans jeter d'erreur)
      let isSettled = false;
      const timeoutId = setTimeout(() => {
        if (!isSettled) {
          isSettled = true;
          uploadTask.cancel();
          reject(new Error("Timeout de connexion à Firebase Storage"));
        }
      }, 5000); // 5 secondes maximum pour établir la connexion
      
      uploadTask.on('state_changed', 
        (snapshot) => {
           // Si on a commencé à transférer, on annule le timeout de connexion initiale
           if (snapshot.bytesTransferred > 0) {
             clearTimeout(timeoutId);
           }
           const progress = snapshot.totalBytes > 0 ? (snapshot.bytesTransferred / snapshot.totalBytes) * 100 : 0;
           if (onProgress) onProgress(progress);
        },
        (error) => {
           if (!isSettled) {
             isSettled = true;
             clearTimeout(timeoutId);
             reject(error);
           }
        },
        async () => {
           if (isSettled) return;
           isSettled = true;
           clearTimeout(timeoutId);
           try {
               const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
               resolve(downloadURL);
           } catch(e) {
               reject(e);
           }
        }
      );
    });
  } catch (firebaseError) {
    console.warn("Échec de Firebase Storage, bascule automatique sur l'hébergement serveur local de secours...", firebaseError);
    if (onProgress) onProgress(20);
    
    try {
      // Étape 2 : Convertir le Blob/Fichier en chaine Base64 pour l'upload local
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const resultStr = reader.result as string;
          // Retirer la signature mime, e.g. "data:image/webp;base64,"
          const base = resultStr.includes(',') ? resultStr.split(',')[1] : resultStr;
          resolve(base);
        };
        reader.onerror = () => reject(new Error("Erreur lors de la conversion locale du fichier."));
        reader.readAsDataURL(file);
      });
      
      if (onProgress) onProgress(50);
      
      const fileType = file instanceof File ? file.type : 'image/webp';
      
      // Étape 3 : Effectuer la requête vers notre endpoint Express local
      const response = await fetch('/api/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          fileName: uniqueName,
          fileType,
          base64Data
        })
      });
      
      if (onProgress) onProgress(80);
      
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || "Réponse d'erreur du serveur d'upload.");
      }
      
      const data = await response.json();
      if (onProgress) onProgress(100);
      
      console.log("Upload de secours local réussi avec URL :", data.url);
      return data.url;
    } catch (localError: any) {
      console.error("Échec complet des deux méthodes d'upload :", localError);
      throw new Error(`Échec de l'upload. Erreur Firebase : ${firebaseError instanceof Error ? firebaseError.message : String(firebaseError)}. Erreur serveur local : ${localError.message || String(localError)}`);
    }
  }
};
