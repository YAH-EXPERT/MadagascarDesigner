export class MLMemoryEngine {
  private dbName = "YAH_ML_Memory";
  private storeName = "qa_pairs";
  private version = 1;

  private async getDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      if (typeof window === "undefined" || !window.indexedDB) {
        reject("IndexedDB not supported");
        return;
      }
      
      const request = indexedDB.open(this.dbName, this.version);

      request.onerror = () => reject(request.error);

      request.onsuccess = () => resolve(request.result);

      request.onupgradeneeded = (event: any) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName, { keyPath: "id", autoIncrement: true });
        }
      };
    });
  }

  // Tokenize and normalize string for basic "ML-like" similarity matching
  private tokenize(text: string): string[] {
    return text.toLowerCase()
      .replace(/[^\w\sàâäéèêëîïôöùûüÿçœæ]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 2); // Ignore short words
  }

  private calculateSimilarity(queryTokens: string[], storedTokens: string[]): number {
    if (queryTokens.length === 0 || storedTokens.length === 0) return 0;
    let matches = 0;
    for (const token of queryTokens) {
      if (storedTokens.includes(token)) matches++;
    }
    return matches / Math.max(queryTokens.length, storedTokens.length);
  }

  public async learn(question: string, answer: string): Promise<void> {
    try {
      const db = await this.getDB();
      const tokens = this.tokenize(question);
      
      return new Promise((resolve, reject) => {
        const transaction = db.transaction([this.storeName], "readwrite");
        const store = transaction.objectStore(this.storeName);
        
        const item = {
          question,
          tokens,
          answer,
          timestamp: Date.now()
        };
        
        const request = store.add(item);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    } catch (e) {
      console.warn("ML Memory learn failed:", e);
    }
  }

  public async recall(question: string): Promise<string | null> {
    try {
      const db = await this.getDB();
      const queryTokens = this.tokenize(question);
      
      if (queryTokens.length === 0) return null;

      return new Promise((resolve, reject) => {
        const transaction = db.transaction([this.storeName], "readonly");
        const store = transaction.objectStore(this.storeName);
        const request = store.getAll();

        request.onsuccess = () => {
          const allRecords = request.result;
          let bestMatch = null;
          let highestScore = 0.3; // Minimum threshold (30% keyword match)

          for (const record of allRecords) {
            const score = this.calculateSimilarity(queryTokens, record.tokens);
            if (score > highestScore) {
              highestScore = score;
              bestMatch = record.answer;
            }
          }

          if (bestMatch) {
            console.log(`[ML MEMORY] Found offline thought with score: ${(highestScore * 100).toFixed(1)}%`);
            resolve(bestMatch);
          } else {
            resolve(null);
          }
        };

        request.onerror = () => reject(request.error);
      });
    } catch (e) {
      console.warn("ML Memory recall failed:", e);
      return null;
    }
  }
}

export const memoryEngine = new MLMemoryEngine();
