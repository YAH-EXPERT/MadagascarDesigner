/**
 * Turbo Engine: Circuit Breaker for API calls
 * Prevents multiple failed network requests from polluting the console
 * and provides instant fallback switching to local engine.
 */
class ApiStatusMonitor {
  private textHealthy = true;
  private ttsHealthy = true;

  public markTextAsFailed() {
    if (this.textHealthy) {
      this.textHealthy = false;
      console.warn("[TURBO ENGINE] Chat Circuit Breaker Activated: Cloud Text API bypassed. Switching to Local Intelligence.");
      setTimeout(() => { this.textHealthy = true; }, 60000); // Retry after 1 minute
    }
  }

  public markTtsAsFailed() {
    if (this.ttsHealthy) {
      this.ttsHealthy = false;
      console.warn("[TURBO ENGINE] TTS Circuit Breaker Activated: Cloud Voice API bypassed. Switching to Browser Voice.");
      setTimeout(() => { this.ttsHealthy = true; }, 60000); // Retry after 1 minute
    }
  }

  public get isTextApiHealthy() {
    return this.textHealthy;
  }

  public get isTtsApiHealthy() {
    return this.ttsHealthy;
  }
}

export const apiStatus = new ApiStatusMonitor();
