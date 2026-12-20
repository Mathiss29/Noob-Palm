import { SoundManager } from '../audio/SoundManager';
import { GameState } from '../core/GameState';
import { rollLootTable } from '../data/lootTables';
import { InventoryGrid } from '../inventory/InventoryGrid';
import { WorldBuilder, WorldContainerAnchor } from './WorldBuilder';

export interface ActiveTimedAction {
  label: string;
  progress: number; // 0..1
  duration: number;
  elapsed: number;
  onComplete: () => void;
}

interface ContainerRuntime {
  anchor: WorldContainerAnchor;
  grid: InventoryGrid;
  unlocked: boolean;
  restockTimer: number;
}

export class HeistManager {
  private containers = new Map<string, ContainerRuntime>();
  public jewelryAlarmDisabled = false;
  public jewelryAlarmCooldown = 0;
  public activeAction: ActiveTimedAction | null = null;

  private state: GameState;
  private world: WorldBuilder;
  private sound: SoundManager;
  private onNotify: (msg: string, type?: 'info' | 'success' | 'error') => void;
  private onAlarmTriggered: (zone: string, x: number, z: number) => void;
  private drillTick = 0;

  constructor(
    state: GameState,
    world: WorldBuilder,
    sound: SoundManager,
    onNotify: (msg: string, type?: 'info' | 'success' | 'error') => void,
    onAlarmTriggered: (zone: string, x: number, z: number) => void
  ) {
    this.state = state;
    this.world = world;
    this.sound = sound;
    this.onNotify = onNotify;
    this.onAlarmTriggered = onAlarmTriggered;

    for (const anchor of world.containerAnchors) {
      const runtime: ContainerRuntime = {
        anchor,
        grid: new InventoryGrid(anchor.cols, anchor.rows),
        unlocked: !anchor.requiredTool,
        restockTimer: 0,
      };
      this.fillContainer(runtime);
      this.containers.set(anchor.id, runtime);
    }
  }

  private fillContainer(runtime: ContainerRuntime): void {
    runtime.grid.clear();
    const drops = rollLootTable(runtime.anchor.tableId);
    for (const d of drops) {
      runtime.grid.autoAddItem(d.itemId, d.qty);
    }
    runtime.unlocked = !runtime.anchor.requiredTool;
    runtime.restockTimer = 0;
  }

  public disableJewelryAlarm(): void {
    if (this.jewelryAlarmDisabled) {
      this.onNotify("L'alarme de la Bijouterie est déjà désactivée.", 'info');
      return;
    }
    this.sound.playLockpick();
    this.jewelryAlarmDisabled = true;
    this.jewelryAlarmCooldown = 180;
    this.world.setAlarmBoxVisual(true);
    this.onNotify('Alarme de la Bijouterie désactivée (3 min) !', 'success');
  }

  public tryInteractContainer(
    anchor: WorldContainerAnchor,
    openGrid: (grid: InventoryGrid, title: string, isLoot: boolean) => void
  ): void {
    const runtime = this.containers.get(anchor.id);
    if (!runtime) return;

    if (anchor.requiresCriminal && !this.state.isCriminal) {
      this.onNotify('Mettez votre masque (touche M) pour voler ce lieu.', 'error');
      return;
    }

    // Trigger jewelry alarm if not disabled
    if (anchor.alarmZone === 'jewelry' && !this.jewelryAlarmDisabled) {
      this.jewelryAlarmDisabled = true;
      this.jewelryAlarmCooldown = 90;
      this.world.setAlarmBoxVisual(true);
      this.sound.playAlarm();
      this.state.addNotoriety(0.6);
      this.onNotify('ALARME BIJOUTERIE DÉCLENCHÉE ! La police arrive !', 'error');
      this.onAlarmTriggered('jewelry', anchor.position.x, anchor.position.z);
    }

    // Tool-gated containers (locker -> lockpick, safe -> mini_drill)
    if (!runtime.unlocked && anchor.requiredTool) {
      const toolId = anchor.requiredTool;
      if (!this.state.hasTool(toolId)) {
        const needed = toolId === 'lockpick_kit' ? 'Kit de crochetage' : 'Mini-Perceuse';
        this.onNotify(`Outil requis : ${needed} (Marché Noir).`, 'error');
        return;
      }

      const duration = anchor.actionDuration ?? 3.0;
      const actionLabel =
        toolId === 'lockpick_kit' ? 'Crochetage du casier...' : 'Perçage du coffre-fort...';
      if (toolId === 'mini_drill') {
        this.sound.playDrill();
        this.onAlarmTriggered('jewelry_drill', anchor.position.x, anchor.position.z);
      } else {
        this.sound.playLockpick();
      }

      this.activeAction = {
        label: actionLabel,
        progress: 0,
        duration,
        elapsed: 0,
        onComplete: () => {
          if (toolId === 'lockpick_kit') {
            this.state.consumeToolUse('lockpick_kit');
          }
          runtime.unlocked = true;
          this.state.addNotoriety(toolId === 'mini_drill' ? 0.8 : 0.35);
          this.sound.playPickup();
          this.onNotify(`${anchor.label} ouvert !`, 'success');
          openGrid(runtime.grid, anchor.label, true);
        },
      };
      return;
    }

    if (runtime.grid.isEmpty()) {
      this.onNotify('Ce conteneur est vide. Revenez plus tard.', 'info');
      return;
    }

    if (anchor.requiresCriminal) {
      this.state.addNotoriety(0.08);
    }
    this.sound.playUiClick();
    openGrid(runtime.grid, anchor.label, true);
  }

  public startTimedAction(label: string, duration: number, onComplete: () => void): void {
    this.activeAction = {
      label,
      progress: 0,
      duration,
      elapsed: 0,
      onComplete,
    };
  }

  public cancelAction(): void {
    this.activeAction = null;
  }

  public update(dt: number): void {
    // Update active timed action (lockpick/drill/car steal)
    if (this.activeAction) {
      this.activeAction.elapsed += dt;
      this.activeAction.progress = Math.min(1, this.activeAction.elapsed / this.activeAction.duration);

      if (this.activeAction.label.includes('Perçage')) {
        this.drillTick += dt;
        if (this.drillTick >= 0.45) {
          this.drillTick = 0;
          this.sound.playDrill();
        }
      }

      if (this.activeAction.elapsed >= this.activeAction.duration) {
        const done = this.activeAction.onComplete;
        this.activeAction = null;
        done();
      }
    }

    // Jewelry alarm reset timer
    if (this.jewelryAlarmCooldown > 0) {
      this.jewelryAlarmCooldown -= dt;
      if (this.jewelryAlarmCooldown <= 0) {
        this.jewelryAlarmDisabled = false;
        this.world.setAlarmBoxVisual(false);
      }
    }

    // Restock empty containers over time
    for (const runtime of this.containers.values()) {
      if (runtime.grid.isEmpty()) {
        runtime.restockTimer += dt;
        if (runtime.restockTimer >= runtime.anchor.restockSeconds) {
          this.fillContainer(runtime);
        }
      }
    }
  }
}
