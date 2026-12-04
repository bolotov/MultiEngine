import { L } from "../deps.ts";

/**
 * UserIntents represents high-level gameplay actions derived from low-level
 * input events.
 */
export interface UserIntents {
  moveForward: boolean;
  moveBackward: boolean;
  strafeLeft: boolean;
  strafeRight: boolean;
  moveUp: boolean;
  moveDown: boolean;
  moveLeft: boolean;
  moveRight: boolean;
  moveNW: boolean;
  moveNE: boolean;
  moveSW: boolean;
  moveSE: boolean;
  jump: boolean;
  run: boolean;
  interact: boolean;
  toggleConsole: boolean;
  toggleProjection: boolean;
  zoomDelta: number;
}

/**
 * InputManager translates hardware events (Keyboard, Mouse) into high-level
 * intents. It decouples game logic from specific input devices.
 */
export class InputManager {
  private keys: Set<string> = new Set();
  private prevKeys: Set<string> = new Set();
  private mouseLocked = false;
  private isEnabled = true;

  // Accumulated mouse and wheel delta since last frame
  private mouseDeltaX = 0;
  private mouseDeltaY = 0;
  private wheelDelta = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.setupListeners();
  }

  public setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
    if (!enabled) {
      this.keys.clear();
      this.prevKeys.clear();
      this.mouseDeltaX = 0;
      this.mouseDeltaY = 0;
    }
  }

  private setupListeners(): void {
    window.addEventListener("keydown", (e) => {
      if (!this.isEnabled && e.code !== "Escape" && e.code !== "Backquote") return;
      this.keys.add(e.code);
      if (e.code === "Space" || e.code === "Backquote" || e.code === "Escape") e.preventDefault();
    });

    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
    });

    this.canvas.addEventListener("click", () => {
      if (!this.mouseLocked && this.isEnabled) {
        this.canvas.requestPointerLock();
      }
    });

    this.canvas.addEventListener("mousedown", (e) => {
      if (!this.mouseLocked && this.isEnabled) {
        this.requestPointerLock();
      }
    });

    document.addEventListener("pointerlockchange", () => {
      this.mouseLocked = document.pointerLockElement === this.canvas;
      L.info(`Mouse Lock: ${this.mouseLocked ? "ACTIVE" : "RELEASED"}`);
    });

    document.addEventListener("mousemove", (e) => {
      if (this.mouseLocked && this.isEnabled) {
        // High-precision accumulation
        this.mouseDeltaX += e.movementX;
        this.mouseDeltaY += e.movementY;
      }
    });

    window.addEventListener("wheel", (e) => {
      if (this.isEnabled) {
        this.wheelDelta += e.deltaY;
      }
    }, { passive: true });
  }

  /**
   * Updates the previous key state. Should be called at the end of the frame.
   */
  public update(): void {
    this.prevKeys = new Set(this.keys);
  }

  private isJustPressed(code: string): boolean {
    return this.keys.has(code) && !this.prevKeys.has(code);
  }

  /**
   * Returns a snapshot of user intents based on current key state.
   */
  public getIntents(): UserIntents {
    if (!this.isEnabled) {
      // Only allow toggle keys while disabled (to exit menu/console)
      return {
        moveForward: false, moveBackward: false, strafeLeft: false, strafeRight: false,
        moveUp: false, moveDown: false, moveLeft: false, moveRight: false,
        moveNW: false, moveNE: false, moveSW: false, moveSE: false,
        jump: false, run: false, interact: false,
        toggleConsole: this.isJustPressed("Backquote"),
        toggleProjection: false,
        zoomDelta: 0,
      };
    }

    const intents = {
      moveForward: this.keys.has("KeyW") || this.keys.has("ArrowUp"),
      moveBackward: this.keys.has("KeyS") || this.keys.has("ArrowDown"),
      strafeLeft: this.keys.has("KeyA") || this.keys.has("ArrowLeft"),
      strafeRight: this.keys.has("KeyD") || this.keys.has("ArrowRight"),
      moveUp: this.keys.has("Numpad8"),
      moveDown: this.keys.has("Numpad2"),
      moveLeft: this.keys.has("Numpad6"),  // Per user doc: 6 is left
      moveRight: this.keys.has("Numpad4"), // Per user doc: 4 is right
      moveNW: this.keys.has("Numpad7"),
      moveNE: this.keys.has("Numpad9"),
      moveSW: this.keys.has("Numpad1"),
      moveSE: this.keys.has("Numpad3"),
      jump: this.keys.has("Space"),
      run: this.keys.has("ShiftLeft") || this.keys.has("ShiftRight"),
      interact: this.isJustPressed("KeyE") || this.isJustPressed("KeyF"),
      toggleConsole: this.isJustPressed("Backquote"),
      toggleProjection: this.isJustPressed("KeyP") || this.isJustPressed("KeyR"),
      zoomDelta: this.wheelDelta,
    };
    this.wheelDelta = 0;
    return intents;
  }

  /**
   * Consumes and returns the mouse movement delta since the last call.
   */
  public consumeMouseDelta(): { x: number; y: number } {
    const delta = { x: this.mouseDeltaX, y: this.mouseDeltaY };
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
    return delta;
  }

  public isMouseLocked(): boolean {
    return this.mouseLocked;
  }

  public requestPointerLock(): void {
    if (this.isEnabled && !this.mouseLocked) {
      try {
        const promise = this.canvas.requestPointerLock() as any;
        if (promise && promise.catch) {
          promise.catch((e: Error) => {
            if (e.name !== "SecurityError") {
              L.warn(`Pointer Lock suppressed: ${e.message}`);
            }
          });
        }
      } catch (e) {
        // Silent fail for non-gesture or rapid-fire requests
      }
    }
  }

  /**
   * Switches the input target to a new canvas (Hard Context Swap).
   */
  public updateTarget(newCanvas: HTMLCanvasElement): void {
    // 1. We don't remove old listeners because we replaced the DOM node
    // but the window listeners stay.
    this.canvas = newCanvas;

    // 2. Re-attach canvas-specific listeners
    this.canvas.addEventListener("click", () => {
      if (!this.mouseLocked && this.isEnabled) {
        this.canvas.requestPointerLock();
      }
    });

    this.canvas.addEventListener("mousedown", (e) => {
      if (!this.mouseLocked && this.isEnabled) {
        this.canvas.requestPointerLock();
      }
    });
  }
}
