export interface SceneRenderer {
  renderFrame(dtMs: number): void;
  resize(width: number, height: number): void;
  destroy(): void;
}

export interface SceneInput {
  poll(): void;
  detach(): void;
}

export interface SceneAudio {
  sync(): void;
  muteAll(): void;
}

export interface SceneHud {
  draw(frameCount: number): void;
  unmount(): void;
}

export interface SceneServices {
  renderer: SceneRenderer;
  input: SceneInput;
  audio: SceneAudio;
  hud: SceneHud;
}

export class SceneController {
  private ready = false;
  private frameCount = 0;
  private renderer: SceneRenderer | null = null;
  private input: SceneInput | null = null;
  private audio: SceneAudio | null = null;
  private hud: SceneHud | null = null;

  mount(services: SceneServices): void {
    if (!services || typeof services !== "object") {
      console.warn("Invalid scene services provided; mount ignored.");
      return;
    }
    this.renderer = services.renderer ?? null;
    this.input = services.input ?? null;
    this.audio = services.audio ?? null;
    this.hud = services.hud ?? null;
    this.ready = Boolean(this.renderer && this.input && this.audio && this.hud);
  }

  update(dtMs: number): void {
    if (!this.ready || !this.renderer || !this.input || !this.audio || !this.hud) {
      return;
    }
    const safeDt = typeof dtMs === "number" && Number.isFinite(dtMs) ? Math.max(0, dtMs) : 0;
    try {
      this.frameCount += 1;
      this.input.poll();
      this.renderer.renderFrame(safeDt);
      this.audio.sync();
      this.hud.draw(this.frameCount);
    } catch (err) {
      console.error("Scene update failed, skipping frame:", err);
    }
  }

  resize(width: number, height: number): void {
    if (!this.ready || !this.renderer) {
      return;
    }
    const safeW = typeof width === "number" && Number.isFinite(width) ? Math.max(1, width) : 1;
    const safeH = typeof height === "number" && Number.isFinite(height) ? Math.max(1, height) : 1;
    this.renderer.resize(safeW, safeH);
  }

  dispose(): void {
    try {
      this.input?.detach();
    } catch (err) {
      console.warn("Failed to detach input:", err);
    }
    try {
      this.audio?.muteAll();
    } catch (err) {
      console.warn("Failed to mute audio:", err);
    }
    try {
      this.hud?.unmount();
    } catch (err) {
      console.warn("Failed to unmount HUD:", err);
    }
    try {
      this.renderer?.destroy();
    } catch (err) {
      console.warn("Failed to destroy renderer:", err);
    }
    this.ready = false;
    this.renderer = null;
    this.input = null;
    this.audio = null;
    this.hud = null;
  }
}
