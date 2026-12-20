import { getItemIconUrl } from '../assets/IconFactory';
import { SoundManager } from '../audio/SoundManager';
import { GameState } from '../core/GameState';
import { getItemDef, GridItemInstance } from '../data/items';
import { InventoryGrid } from '../inventory/InventoryGrid';

interface SellableEntry {
  grid: InventoryGrid;
  sourceLabel: string;
  item: GridItemInstance;
  unitFinalValue: number;
  totalFinalValue: number;
}

export class FenceUI {
  private root: HTMLElement;
  private backdrop: HTMLDivElement;
  private panel: HTMLDivElement;
  private state: GameState;
  private sound: SoundManager;
  private onNotify: (msg: string, type?: 'info' | 'success' | 'error') => void;
  private onCloseCallback: (() => void) | null = null;

  private openFlag = false;
  private pendingCash = 0;
  private nearbyTrunk: { grid: InventoryGrid; label: string } | null = null;

  constructor(
    root: HTMLElement,
    state: GameState,
    sound: SoundManager,
    onNotify: (msg: string, type?: 'info' | 'success' | 'error') => void
  ) {
    this.root = root;
    this.state = state;
    this.sound = sound;
    this.onNotify = onNotify;

    this.backdrop = document.createElement('div');
    this.backdrop.className = 'overlay-backdrop hidden';
    this.backdrop.addEventListener('mousedown', (e) => {
      if (e.target === this.backdrop) this.close();
    });

    this.panel = document.createElement('div');
    this.panel.className = 'panel pointer-auto';
    this.panel.style.minWidth = '540px';
    this.backdrop.appendChild(this.panel);
    this.root.appendChild(this.backdrop);
  }

  public setOnClose(cb: () => void): void {
    this.onCloseCallback = cb;
  }

  public isOpen(): boolean {
    return this.openFlag;
  }

  public open(nearbyTrunk: { grid: InventoryGrid; label: string } | null = null): void {
    this.nearbyTrunk = nearbyTrunk;
    this.openFlag = true;
    this.backdrop.classList.remove('hidden');
    this.render();
  }

  public close(): void {
    if (!this.openFlag) return;
    this.openFlag = false;
    this.backdrop.classList.add('hidden');
    if (this.onCloseCallback) this.onCloseCallback();
  }

  private getSellables(): SellableEntry[] {
    const mult = this.state.getFenceBonusMultiplier();
    const entries: SellableEntry[] = [];

    const collect = (grid: InventoryGrid, sourceLabel: string): void => {
      for (const item of grid.items) {
        const def = getItemDef(item.itemId);
        if (!def.sellable) continue;
        const unitFinalValue = Math.round(def.baseValue * mult);
        entries.push({
          grid,
          sourceLabel,
          item,
          unitFinalValue,
          totalFinalValue: unitFinalValue * item.qty,
        });
      }
    };

    collect(this.state.backpack, 'Sac');
    if (this.nearbyTrunk) {
      collect(this.nearbyTrunk.grid, this.nearbyTrunk.label);
    }
    return entries;
  }

  public render(): void {
    if (!this.openFlag) return;
    const noto = this.state.getNotorietyLevel();
    const bonusPct = noto * 10;
    const sellables = this.getSellables();

    this.panel.innerHTML = '';

    const header = document.createElement('div');
    header.className = 'panel-header';
    const title = document.createElement('div');
    title.className = 'panel-title';
    title.textContent = 'Van du Receleur ($)';
    const closeBtn = document.createElement('button');
    closeBtn.className = 'btn';
    closeBtn.textContent = 'Fermer';
    closeBtn.addEventListener('click', () => {
      this.sound.playUiClick();
      this.close();
    });
    header.append(title, closeBtn);
    this.panel.appendChild(header);

    const info = document.createElement('div');
    info.className = 'status-row';
    info.style.marginBottom = '12px';
    info.innerHTML = `
      <span>Bonus Notoriété (${noto} ★) : <strong style="color:#facc15">+${bonusPct} %</strong></span>
      <span>Paiement en <strong style="color:#f97316">Argent Sale</strong></span>
    `;
    this.panel.appendChild(info);

    const list = document.createElement('div');
    list.className = 'fence-list';

    if (sellables.length === 0) {
      const empty = document.createElement('div');
      empty.style.color = '#94a3b8';
      empty.style.textAlign = 'center';
      empty.style.padding = '28px 0';
      empty.textContent = 'Aucun objet vendable dans votre sac (ou coffre proche).';
      list.appendChild(empty);
    } else {
      for (const entry of sellables) {
        const def = getItemDef(entry.item.itemId);
        const row = document.createElement('div');
        row.className = 'fence-row';

        const left = document.createElement('div');
        left.className = 'fence-row-left';
        const img = document.createElement('img');
        img.src = getItemIconUrl(entry.item.itemId);
        const txt = document.createElement('div');
        txt.innerHTML = `
          <div style="font-weight:700;font-size:13px">${def.name}${entry.item.qty > 1 ? ` x${entry.item.qty}` : ''}</div>
          <div style="font-size:11px;color:#94a3b8">${entry.sourceLabel} • Base $${(def.baseValue * entry.item.qty).toLocaleString('fr-FR')}</div>
        `;
        left.append(img, txt);

        const right = document.createElement('div');
        right.style.display = 'flex';
        right.style.alignItems = 'center';
        right.style.gap = '10px';

        const price = document.createElement('span');
        price.style.color = '#4ade80';
        price.style.fontWeight = '800';
        price.textContent = `+$${entry.totalFinalValue.toLocaleString('fr-FR')}`;

        const sellBtn = document.createElement('button');
        sellBtn.className = 'btn btn-primary';
        sellBtn.textContent = 'Vendre';
        sellBtn.addEventListener('click', () => {
          entry.grid.removeItem(entry.item.instanceId);
          this.pendingCash += entry.totalFinalValue;
          this.state.addNotoriety(0.18);
          this.sound.playUiClick();
          this.render();
        });

        right.append(price, sellBtn);
        row.append(left, right);
        list.appendChild(row);
      }
    }
    this.panel.appendChild(list);

    if (sellables.length > 0) {
      const sellAllRow = document.createElement('div');
      sellAllRow.style.display = 'flex';
      sellAllRow.style.justifyContent = 'flex-end';
      sellAllRow.style.marginBottom = '12px';

      const sumAll = sellables.reduce((s, e) => s + e.totalFinalValue, 0);
      const sellAllBtn = document.createElement('button');
      sellAllBtn.className = 'btn';
      sellAllBtn.textContent = `Tout vendre (+$${sumAll.toLocaleString('fr-FR')})`;
      sellAllBtn.addEventListener('click', () => {
        for (const e of sellables) {
          e.grid.removeItem(e.item.instanceId);
          this.pendingCash += e.totalFinalValue;
        }
        this.state.addNotoriety(Math.min(0.6, sellables.length * 0.1));
        this.sound.playUiClick();
        this.render();
      });
      sellAllRow.appendChild(sellAllBtn);
      this.panel.appendChild(sellAllRow);
    }

    const payout = document.createElement('div');
    payout.className = 'fence-payout-box';
    payout.innerHTML = `
      <div>
        <div style="font-size:12px;color:#bbf7d0">À encaisser</div>
        <div style="font-size:22px;font-weight:900;color:#4ade80">$${this.pendingCash.toLocaleString('fr-FR')}</div>
      </div>
    `;

    const claimBtn = document.createElement('button');
    claimBtn.className = 'btn btn-success';
    claimBtn.disabled = this.pendingCash <= 0;
    claimBtn.textContent = 'Récupérer le cash';
    claimBtn.addEventListener('click', () => {
      const amt = this.pendingCash;
      if (amt <= 0) return;
      this.state.dirtyCash += amt;
      this.pendingCash = 0;
      this.sound.playCash();
      this.onNotify(`+$${amt.toLocaleString('fr-FR')} d'argent sale encaissé !`, 'success');
      this.render();
    });

    payout.appendChild(claimBtn);
    this.panel.appendChild(payout);
  }
}
