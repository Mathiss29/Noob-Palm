export class InputManager {
  private keys = new Set<string>();
  private uiOpen = false;
  private mouseDX = 0;
  private mouseDY = 0;
  private pointerLockCanvas: HTMLElement | null = null;
  private onEscapeCallback: (() => void) | null = null;
  private keyDownHandlers: Array<(code: string, e: KeyboardEvent) => void> = [];

  constructor() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('blur', this.handleBlur);
  }

  public attachCanvas(canvas: HTMLElement): void {
    this.pointerLockCanvas = canvas;
    canvas.addEventListener('click', () => {
      if (!this.uiOpen && !this.isPointerLocked()) {
        this.requestPointerLock();
      }
    });
  }

  public onKeyDown(handler: (code: string, e: KeyboardEvent) => void): void {
    this.keyDownHandlers.push(handler);
  }

  public setEscapeHandler(handler: () => void): void {
    this.onEscapeCallback = handler;
  }

  public setUiOpen(open: boolean): void {
    this.uiOpen = open;
    if (open) {
      this.keys.clear();
      this.exitPointerLock();
    }
  }

  public isUiOpen(): boolean {
    return this.uiOpen;
  }

  public isDown(code: string): boolean {
    if (this.uiOpen) return false;
    return this.keys.has(code);
  }

  public getMoveAxes(): { forward: number; right: number } {
    if (this.uiOpen) return { forward: 0, right: 0 };
    let forward = 0;
    let right = 0;
    // event.code maps physical keys cleanly for both AZERTY (ZQSD) and QWERTY (WASD)
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) right += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) right -= 1;
    return { forward, right };
  }

  public consumeMouseDelta(): { dx: number; dy: number } {
    const out = { dx: this.mouseDX, dy: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return out;
  }

  public isPointerLocked(): boolean {
    return document.pointerLockElement === this.pointerLockCanvas && this.pointerLockCanvas !== null;
  }

  public requestPointerLock(): void {
    if (!this.pointerLockCanvas || this.uiOpen) return;
    try {
      const promise = this.pointerLockCanvas.requestPointerLock() as unknown as Promise<void> | undefined;
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {
          // Ignore browser pointer lock denial
        });
      }
    } catch {
      // Ignore unsupported pointer lock
    }
  }

  public exitPointerLock(): void {
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock();
      } catch {
        // Ignore
      }
    }
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'Tab') {
      e.preventDefault();
    }
    if (e.code === 'Escape' && !e.repeat && this.onEscapeCallback) {
      this.onEscapeCallback();
      return;
    }
    if (!this.uiOpen) {
      this.keys.add(e.code);
    }
    if (!e.repeat) {
      for (const h of this.keyDownHandlers) {
        h(e.code, e);
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleMouseMove = (e: MouseEvent): void => {
    if (this.uiOpen) return;
    if (this.isPointerLocked()) {
      this.mouseDX += e.movementX;
      this.mouseDY += e.movementY;
    }
  };

  private handleBlur = (): void => {
    this.keys.clear();
  };
}
