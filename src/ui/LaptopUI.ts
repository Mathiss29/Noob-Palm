import { getItemIconUrl } from '../assets/IconFactory';
import { SoundManager } from '../audio/SoundManager';
import {
  GameState,
  generateCollectionOrder,
  HIDEOUT_PRICE,
  STATION_PRICES,
  VINNIE_DEBT_INITIAL,
} from '../core/GameState';
import { getItemDef } from '../data/items';
import { VEHICLE_DEFS, VEHICLE_TYPE_LIST, VehicleType } from '../data/vehicles';

type LaptopTab = 'gear' | 'vehicles' | 'empire' | 'debt';

const GEAR_SHOP_IDS = [
  'crowbar',
  'lockpick_kit',
  'mini_drill',
  'duffel_bag',
  'tactical_bag',
  'kevlar_vest',
];

export class LaptopUI {
  private root: HTMLElement;
  private backdrop: HTMLDivElement;
  private panel: HTMLDivElement;

  private state: GameState;
  private sound: SoundManager;
  private onNotify: (msg: string, type?: 'info' | 'success' | 'error') => void;
  private onBuyVehicle: (type: VehicleType) => void;
  private onHideoutPurchased: () => void;
  private onVictory: () => void;
  private onCloseCallback: (() => void) | null = null;

  private openFlag = false;
  private activeTab: LaptopTab = 'gear';
  private refreshInterval: number | null = null;

  constructor(
    root: HTMLElement,
    state: GameState,
    sound: SoundManager,
    onNotify: (msg: string, type?: 'info' | 'success' | 'error') => void,
    onBuyVehicle: (type: VehicleType) => void,
    onHideoutPurchased: () => void,
    onVictory: () => void
  ) {
    this.root = root;
    this.state = state;
    this.sound = sound;
    this.onNotify = onNotify;
    this.onBuyVehicle = onBuyVehicle;
    this.onHideoutPurchased = onHideoutPurchased;
    this.onVictory = onVictory;

    this.backdrop = document.createElement('div');
    this.backdrop.className = 'overlay-backdrop hidden';
    this.backdrop.addEventListener('mousedown', (e) => {
      if (e.target === this.backdrop) this.close();
    });

    this.panel = document.createElement('div');
    this.panel.className = 'panel pointer-auto';
    this.panel.style.width = '780px';
    this.backdrop.appendChild(this.panel);
    this.root.appendChild(this.backdrop);
  }

  public setOnClose(cb: () => void): void {
    this.onCloseCallback = cb;
  }

  public isOpen(): boolean {
    return this.openFlag;
  }

  public open(initialTab: LaptopTab = 'gear'): void {
    this.activeTab = initialTab;
    this.openFlag = true;
    this.backdrop.classList.remove('hidden');
    this.render();

    if (this.refreshInterval !== null) {
      window.clearInterval(this.refreshInterval);
    }
    this.refreshInterval = window.setInterval(() => {
      if (this.openFlag && this.activeTab === 'empire') {
        this.render();
      }
    }, 500);
  }

  public close(): void {
    if (!this.openFlag) return;
    this.openFlag = false;
    this.backdrop.classList.add('hidden');
    if (this.refreshInterval !== null) {
      window.clearInterval(this.refreshInterval);
      this.refreshInterval = null;
    }
    if (this.onCloseCallback) this.onCloseCallback();
  }

  public render(): void {
    if (!this.openFlag) return;
    this.panel.innerHTML = '';

    const header = document.createElement('div');
    header.className = 'panel-header';
    const title = document.createElement('div');
    title.className = 'panel-title';
    title.textContent = 'PC du Marché Noir — PalmNet';

    const cashRow = document.createElement('div');
    cashRow.style.display = 'flex';
    cashRow.style.gap = '14px';
    cashRow.style.fontSize = '13px';
    cashRow.style.fontWeight = '800';
    cashRow.innerHTML = `
      <span style="color:#22c55e">Propre: $${Math.floor(this.state.cleanCash).toLocaleString('fr-FR')}</span>
      <span style="color:#f97316">Sale: $${Math.floor(this.state.dirtyCash).toLocaleString('fr-FR')}</span>
    `;

    const closeBtn = document.createElement('button');
    closeBtn.className = 'btn';
    closeBtn.textContent = 'Fermer';
    closeBtn.addEventListener('click', () => {
      this.sound.playUiClick();
      this.close();
    });

    header.append(title, cashRow, closeBtn);
    this.panel.appendChild(header);

    const tabs = document.createElement('div');
    tabs.className = 'tabs-row';
    const tabDefs: Array<{ id: LaptopTab; label: string }> = [
      { id: 'gear', label: 'Matériel & Sacs' },
      { id: 'vehicles', label: 'Véhicules' },
      { id: 'empire', label: 'Planque & Stations' },
      { id: 'debt', label: 'Dette de Vinnie' },
    ];
    for (const td of tabDefs) {
      const b = document.createElement('button');
      b.className = `tab-btn${this.activeTab === td.id ? ' active' : ''}`;
      b.textContent = td.label;
      b.addEventListener('click', () => {
        this.activeTab = td.id;
        this.sound.playUiClick();
        this.render();
      });
      tabs.appendChild(b);
    }
    this.panel.appendChild(tabs);

    if (this.activeTab === 'gear') this.renderGearTab();
    else if (this.activeTab === 'vehicles') this.renderVehiclesTab();
    else if (this.activeTab === 'empire') this.renderEmpireTab();
    else this.renderDebtTab();
  }

  private renderGearTab(): void {
    const note = document.createElement('div');
    note.style.fontSize = '12px';
    note.style.color = '#94a3b8';
    note.style.marginBottom = '10px';
    note.textContent = "Le matériel du Marché Noir est payable en Argent Sale (prioritaire) ou en Argent Propre.";
    this.panel.appendChild(note);

    const grid = document.createElement('div');
    grid.className = 'cards-grid';

    for (const id of GEAR_SHOP_IDS) {
      const def = getItemDef(id);
      const price = def.buyPrice ?? 0;
      const card = document.createElement('div');
      card.className = 'shop-card';
      card.innerHTML = `
        <div class="shop-card-head">
          <img src="${getItemIconUrl(id)}" alt="${def.name}" />
          <div>
            <div class="shop-card-title">${def.name}</div>
            <div style="font-size:11px;color:#38bdf8">${def.width}x${def.height} cases</div>
          </div>
        </div>
        <div class="shop-card-desc">${def.description}</div>
      `;

      const buyBtn = document.createElement('button');
      buyBtn.className = 'btn btn-primary';
      buyBtn.disabled = !this.state.canAffordAnyCash(price);
      buyBtn.textContent = `Acheter — $${price.toLocaleString('fr-FR')}`;
      buyBtn.addEventListener('click', () => {
        if (!this.state.canAffordAnyCash(price)) return;
        const rem = this.state.backpack.autoAddItem(id, 1, def.maxUses);
        if (rem > 0) {
          const stashRem = this.state.stash.autoAddItem(id, 1, def.maxUses);
          if (stashRem > 0) {
            this.onNotify('Sac et coffre pleins ! Libérez de la place.', 'error');
            return;
          }
          this.onNotify(`${def.name} livré dans votre coffre.`, 'success');
        } else {
          this.onNotify(`${def.name} ajouté à votre sac !`, 'success');
        }
        this.state.spendPreferDirty(price);
        this.sound.playCash();
        this.render();
      });

      card.appendChild(buyBtn);
      grid.appendChild(card);
    }

    this.panel.appendChild(grid);
  }

  private renderVehiclesTab(): void {
    const grid = document.createElement('div');
    grid.className = 'cards-grid';

    for (const type of VEHICLE_TYPE_LIST) {
      const def = VEHICLE_DEFS[type];
      const countOwned = this.state.ownedVehicles.filter((v) => v.type === type).length;

      const card = document.createElement('div');
      card.className = 'shop-card';
      card.innerHTML = `
        <div class="shop-card-title">${def.name}</div>
        <div class="shop-card-desc">${def.description}</div>
        <div style="font-size:12px;color:#cbd5e1">
          Vitesse : <strong>${Math.round(def.maxSpeed * 3.8)} km/h</strong> • Coffre : <strong>${def.trunkCols}x${def.trunkRows}</strong> • PV : <strong>${def.maxHp}</strong>
        </div>
        <div style="font-size:11px;color:#94a3b8">Possédés : ${countOwned}</div>
      `;

      const buyBtn = document.createElement('button');
      buyBtn.className = 'btn btn-primary';
      buyBtn.disabled = !this.state.canAffordAnyCash(def.price);
      buyBtn.textContent = `Acheter — $${def.price.toLocaleString('fr-FR')}`;
      buyBtn.addEventListener('click', () => {
        if (!this.state.spendPreferDirty(def.price)) return;
        this.onBuyVehicle(type);
        this.sound.playCash();
        this.onNotify(`${def.name} livré au parking !`, 'success');
        this.render();
      });

      card.appendChild(buyBtn);
      grid.appendChild(card);
    }

    this.panel.appendChild(grid);
  }

  private renderEmpireTab(): void {
    if (!this.state.hideoutOwned) {
      const card = document.createElement('div');
      card.className = 'shop-card';
      card.innerHTML = `
        <div class="shop-card-title" style="font-size:17px;color:#4ade80">Acheter l'Entrepôt Planque</div>
        <div class="shop-card-desc">
          Devient votre nouveau point de réapparition, agrandit votre coffre en 8x6, répare gratuitement vos véhicules achetés et débloque les 3 stations de votre empire criminel.
        </div>
      `;
      const btn = document.createElement('button');
      btn.className = 'btn btn-success';
      btn.disabled = !this.state.canAffordAnyCash(HIDEOUT_PRICE);
      btn.textContent = `Acheter la Planque — $${HIDEOUT_PRICE.toLocaleString('fr-FR')}`;
      btn.addEventListener('click', () => {
        if (!this.state.spendPreferDirty(HIDEOUT_PRICE)) return;
        this.state.hideoutOwned = true;
        this.state.expandStashForHideout();
        this.onHideoutPurchased();
        this.sound.playCash();
        this.onNotify('Planque acquise ! Stations débloquées.', 'success');
        this.render();
      });
      card.appendChild(btn);
      this.panel.appendChild(card);
      return;
    }

    const grid = document.createElement('div');
    grid.className = 'cards-grid';

    // 1. Laundering Office
    const s = this.state.stations;
    const launderCard = document.createElement('div');
    launderCard.className = 'shop-card';
    launderCard.innerHTML = `<div class="shop-card-title">1. Bureau de Blanchiment</div>`;
    if (!s.launderingOwned) {
      launderCard.innerHTML += `<div class="shop-card-desc">Convertit automatiquement 500 $ d'argent sale en argent propre toutes les 5 secondes.</div>`;
      const buy = document.createElement('button');
      buy.className = 'btn btn-primary';
      buy.disabled = !this.state.canAffordAnyCash(STATION_PRICES.laundering);
      buy.textContent = `Débloquer — $${STATION_PRICES.laundering.toLocaleString('fr-FR')}`;
      buy.addEventListener('click', () => {
        if (!this.state.spendPreferDirty(STATION_PRICES.laundering)) return;
        s.launderingOwned = true;
        this.onHideoutPurchased();
        this.sound.playCash();
        this.render();
      });
      launderCard.appendChild(buy);
    } else {
      launderCard.innerHTML += `
        <div class="shop-card-desc">
          En cours de blanchiment : <strong style="color:#f97316">$${Math.floor(s.launderingPool).toLocaleString('fr-FR')}</strong><br/>
          Rythme : 500 $ → Propre / 5s
        </div>
      `;
      const depRow = document.createElement('div');
      depRow.style.display = 'flex';
      depRow.style.gap = '6px';
      const dep1k = document.createElement('button');
      dep1k.className = 'btn btn-primary';
      dep1k.disabled = this.state.dirtyCash <= 0;
      dep1k.textContent = 'Déposer 1 000 $';
      dep1k.addEventListener('click', () => {
        const amt = Math.min(1000, Math.floor(this.state.dirtyCash));
        if (amt <= 0) return;
        this.state.dirtyCash -= amt;
        s.launderingPool += amt;
        this.sound.playCash();
        this.render();
      });
      const depAll = document.createElement('button');
      depAll.className = 'btn btn-success';
      depAll.disabled = this.state.dirtyCash <= 0;
      depAll.textContent = 'Tout déposer';
      depAll.addEventListener('click', () => {
        const amt = Math.floor(this.state.dirtyCash);
        if (amt <= 0) return;
        this.state.dirtyCash -= amt;
        s.launderingPool += amt;
        this.sound.playCash();
        this.render();
      });
      depRow.append(dep1k, depAll);
      launderCard.appendChild(depRow);
    }
    grid.appendChild(launderCard);

    // 2. Contraband Workbench
    const wbCard = document.createElement('div');
    wbCard.className = 'shop-card';
    wbCard.innerHTML = `<div class="shop-card-title">2. Établi de Contrebande</div>`;
    if (!s.workbenchOwned) {
      wbCard.innerHTML += `<div class="shop-card-desc">Traite une Caisse de contrebande brute en 20s → Caisse traitée (4 800 $).</div>`;
      const buy = document.createElement('button');
      buy.className = 'btn btn-primary';
      buy.disabled = !this.state.canAffordAnyCash(STATION_PRICES.workbench);
      buy.textContent = `Débloquer — $${STATION_PRICES.workbench.toLocaleString('fr-FR')}`;
      buy.addEventListener('click', () => {
        if (!this.state.spendPreferDirty(STATION_PRICES.workbench)) return;
        s.workbenchOwned = true;
        this.onHideoutPurchased();
        this.sound.playCash();
        this.render();
      });
      wbCard.appendChild(buy);
    } else if (s.workbenchReady) {
      wbCard.innerHTML += `<div class="shop-card-desc" style="color:#4ade80">Caisse de contrebande traitée prête !</div>`;
      const claim = document.createElement('button');
      claim.className = 'btn btn-success';
      claim.textContent = 'Récupérer la caisse';
      claim.addEventListener('click', () => {
        const rem = this.state.backpack.autoAddItem('processed_contraband', 1);
        if (rem > 0) {
          const stashRem = this.state.stash.autoAddItem('processed_contraband', 1);
          if (stashRem > 0) {
            this.onNotify('Sac et coffre pleins (2x2 requis).', 'error');
            return;
          }
        }
        s.workbenchReady = false;
        this.sound.playPickup();
        this.onNotify('Caisse traitée récupérée !', 'success');
        this.render();
      });
      wbCard.appendChild(claim);
    } else if (s.workbenchActive) {
      wbCard.innerHTML += `<div class="shop-card-desc">Traitement en cours : <strong>${Math.ceil(s.workbenchTimer)}s</strong> restantes...</div>`;
    } else {
      const hasRaw =
        this.state.backpack.countItemById('raw_contraband') > 0 ||
        this.state.stash.countItemById('raw_contraband') > 0;
      wbCard.innerHTML += `<div class="shop-card-desc">Requis : 1 Caisse de contrebande brute (sac ou coffre).</div>`;
      const start = document.createElement('button');
      start.className = 'btn btn-primary';
      start.disabled = !hasRaw;
      start.textContent = 'Lancer traitement (20s)';
      start.addEventListener('click', () => {
        if (!this.state.backpack.consumeItem('raw_contraband', 1)) {
          if (!this.state.stash.consumeItem('raw_contraband', 1)) return;
        }
        s.workbenchActive = true;
        s.workbenchTimer = 20;
        this.sound.playUiClick();
        this.render();
      });
      wbCard.appendChild(start);
    }
    grid.appendChild(wbCard);

    // 3. Collection Table
    const colCard = document.createElement('div');
    colCard.className = 'shop-card';
    colCard.innerHTML = `<div class="shop-card-title">3. Table de Collection</div>`;
    if (!s.collectionOwned) {
      colCard.innerHTML += `<div class="shop-card-desc">Emballe 3 objets demandés en une Caisse de Collection complète vendable 9 500 $.</div>`;
      const buy = document.createElement('button');
      buy.className = 'btn btn-primary';
      buy.disabled = !this.state.canAffordAnyCash(STATION_PRICES.collection);
      buy.textContent = `Débloquer — $${STATION_PRICES.collection.toLocaleString('fr-FR')}`;
      buy.addEventListener('click', () => {
        if (!this.state.spendPreferDirty(STATION_PRICES.collection)) return;
        s.collectionOwned = true;
        this.onHideoutPurchased();
        this.sound.playCash();
        this.render();
      });
      colCard.appendChild(buy);
    } else {
      const reqHtml = s.collectionOrder
        .map((id) => {
          const def = getItemDef(id);
          const have =
            this.state.backpack.countItemById(id) + this.state.stash.countItemById(id) > 0;
          return `<div style="color:${have ? '#4ade80' : '#fca5a5'}">${have ? '✓' : '✗'} ${def.name}</div>`;
        })
        .join('');
      const allPresent = s.collectionOrder.every(
        (id) => this.state.backpack.countItemById(id) + this.state.stash.countItemById(id) > 0
      );
      colCard.innerHTML += `<div class="shop-card-desc">${reqHtml}</div>`;

      const row = document.createElement('div');
      row.style.display = 'flex';
      row.style.gap = '6px';

      const pack = document.createElement('button');
      pack.className = 'btn btn-success';
      pack.disabled = !allPresent;
      pack.textContent = 'Emballer';
      pack.addEventListener('click', () => {
        for (const id of s.collectionOrder) {
          if (!this.state.backpack.consumeItem(id, 1)) {
            this.state.stash.consumeItem(id, 1);
          }
        }
        const rem = this.state.backpack.autoAddItem('collection_crate', 1);
        if (rem > 0) this.state.stash.autoAddItem('collection_crate', 1);
        s.collectionOrder = generateCollectionOrder();
        this.sound.playCash();
        this.onNotify('Caisse de Collection emballée ($9 500) !', 'success');
        this.render();
      });

      const refresh = document.createElement('button');
      refresh.className = 'btn';
      refresh.disabled = s.collectionCooldown > 0;
      refresh.textContent =
        s.collectionCooldown > 0 ? `${Math.ceil(s.collectionCooldown)}s` : 'Rafraîchir';
      refresh.addEventListener('click', () => {
        s.collectionOrder = generateCollectionOrder();
        s.collectionCooldown = 60;
        this.sound.playUiClick();
        this.render();
      });

      row.append(pack, refresh);
      colCard.appendChild(row);
    }
    grid.appendChild(colCard);

    this.panel.appendChild(grid);
  }

  private renderDebtTab(): void {
    const paid = VINNIE_DEBT_INITIAL - this.state.vinnieDebt;
    const pct = Math.min(100, Math.round((paid / VINNIE_DEBT_INITIAL) * 100));

    const wrap = document.createElement('div');
    wrap.className = 'shop-card';
    wrap.innerHTML = `
      <div class="shop-card-title" style="font-size:18px">Rembourser Vinnie</div>
      <div class="shop-card-desc">
        Vinnie exige <strong>50 000 $ d'Argent Propre</strong> (blanchi via votre Bureau de Blanchiment) pour effacer votre dette et faire de vous le Parrain de Palm Bay.
      </div>
      <div class="status-row" style="margin-top:6px">
        <span>Payé : <strong style="color:#4ade80">$${Math.floor(paid).toLocaleString('fr-FR')}</strong></span>
        <span>Restant : <strong style="color:#f59e0b">$${Math.floor(this.state.vinnieDebt).toLocaleString('fr-FR')}</strong></span>
      </div>
      <div class="debt-progress">
        <div class="debt-progress-fill" style="width:${pct}%"></div>
      </div>
    `;

    const row = document.createElement('div');
    row.style.display = 'flex';
    row.style.gap = '10px';
    row.style.flexWrap = 'wrap';

    const payPartial = document.createElement('button');
    payPartial.className = 'btn btn-success';
    payPartial.disabled = this.state.cleanCash <= 0 || this.state.vinnieDebt <= 0;
    const amountAvail = Math.min(Math.floor(this.state.cleanCash), Math.floor(this.state.vinnieDebt));
    payPartial.textContent =
      this.state.vinnieDebt <= 0
        ? 'Dette soldée !'
        : `Payer $${amountAvail.toLocaleString('fr-FR')} (Argent Propre)`;
    payPartial.addEventListener('click', () => {
      if (amountAvail <= 0) return;
      this.state.cleanCash -= amountAvail;
      this.state.vinnieDebt = Math.max(0, this.state.vinnieDebt - amountAvail);
      this.sound.playCash();
      if (this.state.vinnieDebt <= 0 && !this.state.victoryReached) {
        this.state.victoryReached = true;
        this.close();
        this.onVictory();
        return;
      }
      this.render();
    });

    row.appendChild(payPartial);
    wrap.appendChild(row);
    this.panel.appendChild(wrap);
  }
}
