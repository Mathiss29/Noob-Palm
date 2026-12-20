import { GameState } from '../core/GameState';
import { ActiveTimedAction } from '../world/HeistManager';
import { PoliceCruiser, PoliceHudState } from '../world/PoliceManager';
import { VehicleHudInfo } from '../world/VehicleManager';
import { WorldBuilder } from '../world/WorldBuilder';

export class HUD {
  private container: HTMLDivElement;
  private cleanEl: HTMLSpanElement;
  private dirtyEl: HTMLSpanElement;
  private starsEl: HTMLSpanElement;
  private bonusEl: HTMLSpanElement;
  private modeBadge: HTMLSpanElement;
  private hpFill: HTMLDivElement;

  private chaseBanner: HTMLDivElement;
  private chaseTitle: HTMLDivElement;
  private chaseSub: HTMLDivElement;
  private escapeFill: HTMLDivElement;

  private promptEl: HTMLDivElement;
  private actionBox: HTMLDivElement;
  private actionLabel: HTMLDivElement;
  private actionFill: HTMLDivElement;

  private vehicleBox: HTMLDivElement;
  private speedEl: HTMLDivElement;
  private vehNameEl: HTMLDivElement;
  private vehHpFill: HTMLDivElement;

  private toastStack: HTMLDivElement;
  private minimapCanvas: HTMLCanvasElement;
  private minimapCtx: CanvasRenderingContext2D | null;
  private minimapBlink = 0;

  constructor(root: HTMLElement) {
    this.container = document.createElement('div');

    // Top-left status cluster
    const topLeft = document.createElement('div');
    topLeft.className = 'hud-top-left';

    const cashPill = document.createElement('div');
    cashPill.className = 'hud-pill';
    this.cleanEl = document.createElement('span');
    this.cleanEl.className = 'hud-cash-clean';
    this.dirtyEl = document.createElement('span');
    this.dirtyEl.className = 'hud-cash-dirty';
    cashPill.append(this.cleanEl, this.dirtyEl);

    const statusPill = document.createElement('div');
    statusPill.className = 'hud-pill';
    this.modeBadge = document.createElement('span');
    this.modeBadge.className = 'hud-badge civil';
    this.starsEl = document.createElement('span');
    this.starsEl.className = 'hud-stars';
    this.bonusEl = document.createElement('span');
    this.bonusEl.style.fontSize = '11px';
    this.bonusEl.style.color = '#cbd5e1';
    statusPill.append(this.modeBadge, this.starsEl, this.bonusEl);

    const hpPill = document.createElement('div');
    hpPill.className = 'hud-pill';
    const hpLbl = document.createElement('span');
    hpLbl.style.fontSize = '11px';
    hpLbl.style.color = '#94a3b8';
    hpLbl.textContent = 'PV';
    const hpWrap = document.createElement('div');
    hpWrap.className = 'hud-bar-wrap';
    this.hpFill = document.createElement('div');
    this.hpFill.className = 'hud-bar-fill';
    this.hpFill.style.background = 'linear-gradient(90deg, #ef4444, #22c55e)';
    hpWrap.appendChild(this.hpFill);
    hpPill.append(hpLbl, hpWrap);

    topLeft.append(cashPill, statusPill, hpPill);

    // Chase banner
    this.chaseBanner = document.createElement('div');
    this.chaseBanner.className = 'hud-chase-banner hidden';
    this.chaseTitle = document.createElement('div');
    this.chaseTitle.className = 'hud-chase-title';
    this.chaseSub = document.createElement('div');
    this.chaseSub.className = 'hud-chase-sub';
    const escWrap = document.createElement('div');
    escWrap.className = 'hud-escape-bar';
    this.escapeFill = document.createElement('div');
    this.escapeFill.className = 'hud-escape-fill';
    escWrap.appendChild(this.escapeFill);
    this.chaseBanner.append(this.chaseTitle, this.chaseSub, escWrap);

    // Top-right minimap
    const topRight = document.createElement('div');
    topRight.className = 'hud-top-right';
    const mmWrap = document.createElement('div');
    mmWrap.className = 'minimap-wrap';
    this.minimapCanvas = document.createElement('canvas');
    this.minimapCanvas.width = 186;
    this.minimapCanvas.height = 186;
    this.minimapCtx = this.minimapCanvas.getContext('2d');
    mmWrap.appendChild(this.minimapCanvas);
    const legend = document.createElement('div');
    legend.style.fontSize = '10px';
    legend.style.color = '#e2e8f0';
    legend.style.background = 'rgba(10,15,28,0.65)';
    legend.style.padding = '3px 7px';
    legend.style.borderRadius = '6px';
    legend.textContent = 'M:Motel • S:Supérette • G:Station • B:Bijou • $:Receleur • P:Planque';
    topRight.append(mmWrap, legend);

    // Vehicle panel
    this.vehicleBox = document.createElement('div');
    this.vehicleBox.className = 'hud-vehicle hidden';
    this.vehNameEl = document.createElement('div');
    this.vehNameEl.style.fontSize = '11px';
    this.vehNameEl.style.color = '#94a3b8';
    this.speedEl = document.createElement('div');
    this.speedEl.className = 'hud-speed';
    const vehHpWrap = document.createElement('div');
    vehHpWrap.className = 'hud-bar-wrap';
    vehHpWrap.style.width = '100%';
    vehHpWrap.style.marginTop = '6px';
    this.vehHpFill = document.createElement('div');
    this.vehHpFill.className = 'hud-bar-fill';
    this.vehHpFill.style.background = '#38bdf8';
    vehHpWrap.appendChild(this.vehHpFill);
    this.vehicleBox.append(this.vehNameEl, this.speedEl, vehHpWrap);

    // Interaction prompt
    this.promptEl = document.createElement('div');
    this.promptEl.className = 'hud-prompt hidden';

    // Timed action bar
    this.actionBox = document.createElement('div');
    this.actionBox.className = 'hud-action-bar hidden';
    this.actionLabel = document.createElement('div');
    this.actionLabel.style.fontSize = '12px';
    this.actionLabel.style.fontWeight = '700';
    this.actionLabel.style.marginBottom = '5px';
    const aWrap = document.createElement('div');
    aWrap.className = 'hud-bar-wrap';
    aWrap.style.width = '100%';
    this.actionFill = document.createElement('div');
    this.actionFill.className = 'hud-bar-fill';
    this.actionFill.style.background = '#38bdf8';
    aWrap.appendChild(this.actionFill);
    this.actionBox.append(this.actionLabel, aWrap);

    // Crosshair & controls hint
    const crosshair = document.createElement('div');
    crosshair.className = 'hud-crosshair';

    const hint = document.createElement('div');
    hint.className = 'hud-controls-hint';
    hint.textContent =
      'ZQSD/WASD: Bouger • E: Interagir • F: Voiture • M: Masque • Tab/I: Inventaire • G: Se rendre • Échap: Pause';

    this.toastStack = document.createElement('div');
    this.toastStack.className = 'toast-stack';

    this.container.append(
      topLeft,
      this.chaseBanner,
      topRight,
      this.vehicleBox,
      this.promptEl,
      this.actionBox,
      crosshair,
      hint,
      this.toastStack
    );
    root.appendChild(this.container);
  }

  public setVisible(visible: boolean): void {
    this.container.classList.toggle('hidden', !visible);
  }

  public notify(msg: string, type: 'info' | 'success' | 'error' = 'info'): void {
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    this.toastStack.appendChild(el);
    window.setTimeout(() => {
      el.remove();
    }, 3200);
  }

  public update(
    dt: number,
    state: GameState,
    policeHud: PoliceHudState,
    vehHud: VehicleHudInfo,
    activeAction: ActiveTimedAction | null,
    promptText: string | null,
    world: WorldBuilder,
    playerX: number,
    playerZ: number,
    playerYaw: number,
    cruisers: PoliceCruiser[]
  ): void {
    this.cleanEl.textContent = `Propre $${Math.floor(state.cleanCash).toLocaleString('fr-FR')}`;
    this.dirtyEl.textContent = `Sale $${Math.floor(state.dirtyCash).toLocaleString('fr-FR')}`;

    const noto = state.getNotorietyLevel();
    this.starsEl.textContent = '★'.repeat(noto) + '☆'.repeat(5 - noto);
    this.bonusEl.textContent = `(+${noto * 10}%)`;

    if (state.isCriminal) {
      this.modeBadge.className = 'hud-badge criminal';
      this.modeBadge.textContent =
        state.maskCooldown > 0
          ? `[CRIMINEL ${Math.ceil(state.maskCooldown)}s]`
          : '[CRIMINEL]';
    } else {
      this.modeBadge.className = 'hud-badge civil';
      this.modeBadge.textContent = '[CIVIL]';
    }

    this.hpFill.style.width = `${Math.max(0, Math.min(100, state.playerHp))}%`;

    // Chase banner
    if (policeHud.inChase) {
      this.chaseBanner.classList.remove('hidden');
      this.chaseBanner.classList.toggle('cooling', !policeHud.spotted);
      if (policeHud.spotted) {
        this.chaseTitle.textContent = 'POURSUITE POLICE';
        this.chaseSub.textContent = 'Brisez la ligne de vue • [G] Se rendre';
        this.escapeFill.style.width = '0%';
      } else {
        this.chaseTitle.textContent = `FUITE EN COURS — ${policeHud.escapeSecondsLeft}s`;
        this.chaseSub.textContent = 'Restez caché pour semer la police • [G] Se rendre';
        this.escapeFill.style.width = `${Math.round(policeHud.escapeProgress * 100)}%`;
      }
    } else {
      this.chaseBanner.classList.add('hidden');
    }

    // Vehicle HUD
    if (vehHud.driving) {
      this.vehicleBox.classList.remove('hidden');
      this.vehNameEl.textContent = `${vehHud.name}${vehHud.stolen ? ' (VOLÉ)' : ''}`;
      this.speedEl.innerHTML = `${vehHud.speedKmh}<span>km/h</span>`;
      const pct = Math.max(0, Math.min(100, (vehHud.hp / vehHud.maxHp) * 100));
      this.vehHpFill.style.width = `${pct}%`;
      this.vehHpFill.style.background = pct < 30 ? '#ef4444' : pct < 60 ? '#f59e0b' : '#22c55e';
    } else {
      this.vehicleBox.classList.add('hidden');
    }

    // Context prompt
    if (promptText) {
      this.promptEl.textContent = promptText;
      this.promptEl.classList.remove('hidden');
    } else {
      this.promptEl.classList.add('hidden');
    }

    // Timed action bar
    if (activeAction) {
      this.actionBox.classList.remove('hidden');
      this.actionLabel.textContent = `${activeAction.label} ${Math.round(activeAction.progress * 100)}%`;
      this.actionFill.style.width = `${Math.round(activeAction.progress * 100)}%`;
    } else {
      this.actionBox.classList.add('hidden');
    }

    this.drawMinimap(dt, world, playerX, playerZ, playerYaw, cruisers, policeHud.inChase);
  }

  private drawMinimap(
    dt: number,
    world: WorldBuilder,
    px: number,
    pz: number,
    pyaw: number,
    cruisers: PoliceCruiser[],
    inChase: boolean
  ): void {
    const ctx = this.minimapCtx;
    if (!ctx) return;

    this.minimapBlink += dt;
    const w = this.minimapCanvas.width;
    const h = this.minimapCanvas.height;
    const scaleX = w / 230;
    const scaleZ = h / 200;

    const toMX = (wx: number): number => (wx + 115) * scaleX;
    const toMY = (wz: number): number => (wz + 100) * scaleZ;

    // Grass background
    ctx.fillStyle = '#1e3a2f';
    ctx.fillRect(0, 0, w, h);

    // Beach & sea
    ctx.fillStyle = '#c2a46d';
    ctx.fillRect(0, toMY(58), w, h);
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(0, toMY(86), w, h);

    // Roads
    ctx.fillStyle = '#475569';
    for (const rz of world.roadZ) {
      ctx.fillRect(toMX(-98), toMY(rz - 7), 196 * scaleX, 14 * scaleZ);
    }
    for (const rx of world.roadX) {
      ctx.fillRect(toMX(rx - 7), toMY(-64), 14 * scaleX, 124 * scaleZ);
    }

    // Landmarks
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const lm of world.landmarks) {
      const mx = toMX(lm.x);
      const my = toMY(lm.z);
      ctx.fillStyle = lm.color;
      if (lm.kind === 'dumpster') {
        ctx.fillRect(mx - 2.5, my - 2.5, 5, 5);
      } else {
        ctx.beginPath();
        ctx.arc(mx, my, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.fillText(lm.label, mx, my + 0.5);
      }
    }

    // Police cruisers
    const flash = Math.floor(this.minimapBlink * 6) % 2 === 0;
    for (const c of cruisers) {
      if (!c.active) continue;
      ctx.fillStyle = inChase ? (flash ? '#ef4444' : '#3b82f6') : '#60a5fa';
      ctx.beginPath();
      ctx.arc(toMX(c.position.x), toMY(c.position.z), 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player arrow
    ctx.save();
    ctx.translate(toMX(px), toMY(pz));
    ctx.rotate(-pyaw + Math.PI);
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, 5);
    ctx.lineTo(-4.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
