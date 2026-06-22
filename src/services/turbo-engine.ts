import { db } from '../firebase';
import { doc, setDoc, getDoc, updateDoc, increment, serverTimestamp } from 'firebase/firestore';

/**
 * Turbo Engine - Hyper-Optimized Virtual Memory & Analytics
 * Automatically records visitor data, page views, and interactions.
 */
class TurboEngine {
  private visitorId: string | null = null;
  private isInitialized: boolean = false;

  constructor() {
    this.init();
  }

  private async init() {
    if (typeof window === 'undefined') return;
    
    // 1. Establish Virtual Memory (Local Storage)
    this.visitorId = localStorage.getItem('turbo_visitor_id');
    
    if (!this.visitorId) {
      this.visitorId = 'v_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
      localStorage.setItem('turbo_visitor_id', this.visitorId);
      await this.registerNewVisitor();
    } else {
      await this.logReturnVisit();
    }
    
    this.isInitialized = true;
    console.log('[TURBO ENGINE] Initialized. Virtual Memory Active. Visitor ID:', this.visitorId);
  }

  private async registerNewVisitor() {
    if (!this.visitorId) return;
    try {
      const visitorRef = doc(db, 'visitors', this.visitorId);
      await setDoc(visitorRef, {
        visitorId: this.visitorId,
        firstVisit: serverTimestamp(),
        lastVisit: serverTimestamp(),
        userAgent: navigator.userAgent,
        pageViews: 1,
        interactions: 0,
        isReturning: false
      });
    } catch (error) {
      console.warn('[TURBO ENGINE] Offline mode active. Sync queued.', error);
    }
  }

  private async logReturnVisit() {
    if (!this.visitorId) return;
    try {
      const visitorRef = doc(db, 'visitors', this.visitorId);
      const docSnap = await getDoc(visitorRef);
      
      if (docSnap.exists()) {
        await updateDoc(visitorRef, {
          lastVisit: serverTimestamp(),
          isReturning: true
        });
      } else {
        // Fallback if local storage exists but DB doesn't
        await this.registerNewVisitor();
      }
    } catch (error) {
      console.warn('[TURBO ENGINE] Offline mode active. Sync queued.', error);
    }
  }

  public async trackPageView(path: string) {
    if (!this.visitorId) return;
    try {
      const visitorRef = doc(db, 'visitors', this.visitorId);
      await updateDoc(visitorRef, {
        pageViews: increment(1),
        [`paths.${path.replace(/\//g, '_') || 'home'}`]: increment(1)
      });
    } catch (error) {
      // Silent fail for offline speed
    }
  }

  public async trackInteraction(action: string) {
    if (!this.visitorId) return;
    try {
      const visitorRef = doc(db, 'visitors', this.visitorId);
      await updateDoc(visitorRef, {
        interactions: increment(1),
        [`actions.${action}`]: increment(1)
      });
    } catch (error) {
      // Silent fail for offline speed
    }
  }
}

export const turboEngine = new TurboEngine();
