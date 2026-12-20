import { SaveManager } from '../core/SaveManager';

export class MenuUI {
  private root: HTMLElement;
  private titleBackdrop: HTMLDivElement;
  private pauseBackdrop: HTMLDivElement;
  private arrestBackdrop: HTMLDivElement;
  private arrestText: HTMLParagraphElement;
  private victoryBackdrop: HTMLDivElement;
  private victoryStats: HTMLDivElement;

  private titleOpen = true;
  private pauseOpen = false;
  private arrestOpen = false;
  private victoryOpen = false;

  constructor(
    root: HTMLElement,
    callbacks: {
      onStartNew: () => void;
      onContinue: () => void;
      onResume: () => void;
      onSave: () => void;
      onReset: () => void;
      onDismissArrest: () => void;
      onFreeRoam: () => void;
    }
  ) {
    this.root = root;

    // 1. Main Title Screen
    this.titleBackdrop = document.createElement('div');
    this.titleBackdrop.className = 'overlay-backdrop';
    const hasSave = SaveManager.hasSave();
    this.titleBackdrop.innerHTML = `
      <div class="panel title-card pointer-auto">
        <h1 class="title-logo">NOOB PALM</h1>
        <p class="title-sub">
          Sorti de prison sans un sou à Palm Bay, Vinnie exige <strong>50 000 $ d'argent propre</strong> pour effacer votre dette.
          Cambriolez, revendez au Receleur, achetez votre Planque et bâtissez votre empire.
        </p>
        <div class="title-actions">
          ${
            hasSave
              ? '<button id="btn-continue" class="btn btn-success">Continuer</button>'
              : ''
          }
          <button id="btn-new-game" class="btn btn-primary">${hasSave ? 'Nouvelle partie' : 'Jouer'}</button>
        </div>
        <div class="controls-table">
          <kbd>ZQSD / WASD</kbd><span>Déplacement / Conduite (AZERTY & QWERTY)</span>
          <kbd>Shift / Espace</kbd><span>Sprint / Saut ou Frein à main</span>
          <kbd>Souris</kbd><span>Caméra 3e personne (clic sur le jeu)</span>
          <kbd>M</kbd><span>Mettre / Enlever le masque (Civil ↔ Criminel)</span>
          <kbd>E</kbd><span>Interagir (fouiller, coffre, Receleur, PC)</span>
          <kbd>F</kbd><span>Entrer / Sortir / Voler un véhicule</span>
          <kbd>Tab / I</kbd><span>Inventaire (R pour pivoter un objet)</span>
          <kbd>G</kbd><span>Se rendre à la police en poursuite</span>
        </div>
      </div>
    `;
    this.titleBackdrop.querySelector('#btn-new-game')?.addEventListener('click', () => {
      this.titleOpen = false;
      this.titleBackdrop.classList.add('hidden');
      callbacks.onStartNew();
    });
    this.titleBackdrop.querySelector('#btn-continue')?.addEventListener('click', () => {
      this.titleOpen = false;
      this.titleBackdrop.classList.add('hidden');
      callbacks.onContinue();
    });

    // 2. Pause Menu
    this.pauseBackdrop = document.createElement('div');
    this.pauseBackdrop.className = 'overlay-backdrop hidden';
    this.pauseBackdrop.innerHTML = `
      <div class="panel title-card pointer-auto" style="max-width:440px">
        <h2 class="panel-title" style="font-size:26px;margin-bottom:14px">PAUSE</h2>
        <div class="title-actions" style="flex-direction:column">
          <button id="btn-resume" class="btn btn-primary">Reprendre</button>
          <button id="btn-save" class="btn btn-success">Sauvegarder</button>
          <button id="btn-reset" class="btn btn-danger">Réinitialiser la partie</button>
        </div>
      </div>
    `;
    this.pauseBackdrop.querySelector('#btn-resume')?.addEventListener('click', () => {
      this.hidePause();
      callbacks.onResume();
    });
    this.pauseBackdrop.querySelector('#btn-save')?.addEventListener('click', () => {
      callbacks.onSave();
    });
    this.pauseBackdrop.querySelector('#btn-reset')?.addEventListener('click', () => {
      this.hidePause();
      callbacks.onReset();
    });

    // 3. Arrest / Surrender modal
    this.arrestBackdrop = document.createElement('div');
    this.arrestBackdrop.className = 'overlay-backdrop hidden';
    this.arrestBackdrop.innerHTML = `
      <div class="panel title-card pointer-auto" style="max-width:440px">
        <h2 class="panel-title" style="font-size:24px;color:#fca5a5">INTERPELLÉ</h2>
        <p id="arrest-text" class="title-sub"></p>
        <div class="title-actions">
          <button id="btn-arrest-ok" class="btn btn-primary">Repartir</button>
        </div>
      </div>
    `;
    this.arrestText = this.arrestBackdrop.querySelector('#arrest-text') as HTMLParagraphElement;
    this.arrestBackdrop.querySelector('#btn-arrest-ok')?.addEventListener('click', () => {
      this.arrestOpen = false;
      this.arrestBackdrop.classList.add('hidden');
      callbacks.onDismissArrest();
    });

    // 4. Victory Screen
    this.victoryBackdrop = document.createElement('div');
    this.victoryBackdrop.className = 'overlay-backdrop hidden';
    this.victoryBackdrop.innerHTML = `
      <div class="panel title-card pointer-auto">
        <h1 class="title-logo" style="font-size:36px">PARRAIN DE PALM BAY</h1>
        <p class="title-sub">
          Félicitations ! Vous avez remboursé les <strong>50 000 $</strong> d'argent propre à Vinnie. Palm Bay vous appartient désormais !
        </p>
        <div id="victory-stats" style="font-size:13px;color:#e2e8f0;margin-bottom:18px"></div>
        <div class="title-actions">
          <button id="btn-freeroam" class="btn btn-success">Continuer en mode libre</button>
        </div>
      </div>
    `;
    this.victoryStats = this.victoryBackdrop.querySelector('#victory-stats') as HTMLDivElement;
    this.victoryBackdrop.querySelector('#btn-freeroam')?.addEventListener('click', () => {
      this.victoryOpen = false;
      this.victoryBackdrop.classList.add('hidden');
      callbacks.onFreeRoam();
    });

    this.root.append(
      this.titleBackdrop,
      this.pauseBackdrop,
      this.arrestBackdrop,
      this.victoryBackdrop
    );
  }

  public isAnyOpen(): boolean {
    return this.titleOpen || this.pauseOpen || this.arrestOpen || this.victoryOpen;
  }

  public isTitleOpen(): boolean {
    return this.titleOpen;
  }

  public isPauseOpen(): boolean {
    return this.pauseOpen;
  }

  public showPause(): void {
    this.pauseOpen = true;
    this.pauseBackdrop.classList.remove('hidden');
  }

  public hidePause(): void {
    this.pauseOpen = false;
    this.pauseBackdrop.classList.add('hidden');
  }

  public showArrest(surrendered: boolean, hasHideout: boolean): void {
    this.arrestOpen = true;
    const respawn = hasHideout ? 'à la Planque' : 'au Motel Cactus';
    this.arrestText.textContent = surrendered
      ? `Vous vous êtes rendu. Contenu du sac et argent sale confisqués. Vos outils équipés, argent propre et véhicules achetés sont conservés. Retour ${respawn}.`
      : `Arrestation forcée ! Contenu du sac, argent sale et outils équipés perdus. Votre argent propre et vos véhicules achetés sont intacts. Retour ${respawn}.`;
    this.arrestBackdrop.classList.remove('hidden');
  }

  public showVictory(cleanCash: number, ownedVehiclesCount: number): void {
    this.victoryOpen = true;
    this.victoryStats.innerHTML = `Argent propre restant : <strong style="color:#4ade80">$${Math.floor(cleanCash).toLocaleString('fr-FR')}</strong> • Véhicules possédés : <strong>${ownedVehiclesCount}</strong>`;
    this.victoryBackdrop.classList.remove('hidden');
  }
}
