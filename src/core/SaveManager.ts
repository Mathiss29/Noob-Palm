import { GameState, SavePayload } from './GameState';

const SAVE_KEY = 'noob_palm_save_v1';

export class SaveManager {
  public static hasSave(): boolean {
    try {
      return localStorage.getItem(SAVE_KEY) !== null;
    } catch {
      return false;
    }
  }

  public static save(state: GameState): boolean {
    try {
      const payload = state.toSavePayload();
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  public static load(state: GameState): boolean {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw) as SavePayload;
      if (!parsed || typeof parsed !== 'object') return false;
      state.applySavePayload(parsed);
      return true;
    } catch {
      return false;
    }
  }

  public static clear(): void {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
}
