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
  private view: SceneServices | null = null;
  private frameCount = 0;

  mount(services: SceneServices): void {
    this.view = services;
  }

  update(dtMs: number): void {
    const view = this.requireView();
    this.frameCount += 1;
    view.input.poll();
    view.renderer.renderFrame(dtMs);
    view.audio.sync();
    view.hud.draw(this.frameCount);
  }

  resize(width: number, height: number): void {
    this.requireView().renderer.resize(width, height);
  }

  dispose(): void {
    const view = this.view;
    if (!view) return;
    this.view = null;
    view.input.detach();
    view.audio.muteAll();
    view.hud.unmount();
    view.renderer.destroy();
  }

  private requireView(): SceneServices {
    if (!this.view) throw new Error("Scene view is not mounted.");
    return this.view;
  }
}
