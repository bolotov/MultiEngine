/**
 * Tabbed Overlay System (ESC key).
 * Salvaged and modernized from the Overlay System Specification.
 */
export class Overlay {
  private element: HTMLDivElement;
  private isOpen = false;

  constructor(private callbacks: {
    onToggleLevel: () => void,
    onToggleMinimap: (show: boolean) => void,
    onSetResolution: (w: number, h: number) => void,
    onSetRenderer: (index: number) => void,
    onSetMotionFeel: (val: number) => void,
    onSetMouseSensitivity: (val: number) => void,
    onSetTextured?: (enabled: boolean) => void,
    onSetDithered?: (enabled: boolean) => void,
    onSetAlwaysRender?: (enabled: boolean) => void,
    onSetClippingDistance?: (dist: number) => void,
    onSetMaxParticles?: (count: number) => void,
    onSetRenderMode?: (mode: number) => void,
    onOpen?: () => void,
    onClose?: () => void,
  }) {
    this.element = document.createElement("div");
    this.setupStyles();
    this.render();
    document.body.appendChild(this.element);

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        this.toggle();
      }
    });
  }

  public toggle(): void {
    this.isOpen = !this.isOpen;
    this.element.style.display = this.isOpen ? "flex" : "none";
    if (this.isOpen) {
      if (this.callbacks.onOpen) this.callbacks.onOpen();
    } else {
      if (this.callbacks.onClose) this.callbacks.onClose();
    }
  }

  private render(): void {
    this.element.innerHTML = `
      <div style="background: #333; border: 2px solid #555; padding: 20px; min-width: 400px; color: #eee;">
        <h2 style="margin-top: 0;">System Settings</h2>

        <div class="tabs" style="display: flex; border-bottom: 1px solid #555; margin-bottom: 15px;">
          <button class="tab-btn active" data-tab="game">Game</button>
          <button class="tab-btn" data-tab="graphics">Graphics</button>
          <button class="tab-btn" data-tab="physics">Physics</button>
        </div>

        <div id="tab-game" class="tab-content">
          <button id="btn-toggle-level">Load ASCII Level</button><br><br>
          <label><input type="checkbox" id="chk-minimap" checked> Show Minimap (M)</label>
        </div>

        <div id="tab-graphics" class="tab-content" style="display: none;">
          <label>Renderer:
            <select id="sel-renderer">
              <option value="0">Raycast (FPS)</option>
              <option value="1">Pixel Iso</option>
              <option value="2">Vector Iso</option>
              <option value="3">Architect (Smooth Topo)</option>
            </select>
          </label><br><br>
          <label><input type="checkbox" id="chk-textured" checked> Enable Textures</label><br>
          <label><input type="checkbox" id="chk-dithered" checked> Enable Dithering</label><br>
          <label><input type="checkbox" id="chk-always-render"> Force Constant Render</label><br><br>
          <label>Clipping Distance: <input type="range" id="rng-clip" min="10" max="100" step="5" value="40"></label><br><br>
          <label>Max Particles: <input type="range" id="rng-particles" min="100" max="5000" step="100" value="2000"></label><br><br>
          <label>Optimisation Mode:
            <select id="sel-opt-mode">
              <option value="0">Real-time (Heavy)</option>
              <option value="1">Cached Cycle (Expert)</option>
            </select>
          </label><br><br>
          <label>Resolution:
            <select id="sel-res">
              <option value="320,200">320x200</option>
              <option value="640,400">640x400</option>
            </select>
          </label>
        </div>

        <div id="tab-physics" class="tab-content" style="display: none;">
          <label>Motion Feel: <input type="range" id="rng-motion" min="0.5" max="2.0" step="0.1" value="1.0"></label><br><br>
          <label>Mouse Sensitivity: <input type="range" id="rng-sensitivity" min="0.001" max="0.02" step="0.001" value="0.006"></label>
        </div>

        <div style="margin-top: 20px; text-align: right;">
          <button id="btn-resume" style="padding: 5px 15px;">RESUME (ESC)</button>
        </div>
      </div>
    `;

    this.setupInternalListeners();
  }

  /**
   * Dynamically updates the renderer selection dropdown.
   */
  public updateRendererOptions(options: { name: string, value: number }[]): void {
    const select = this.element.querySelector("#sel-renderer") as HTMLSelectElement;
    if (!select) return;

    select.innerHTML = options.map(opt =>
      `<option value="${opt.value}">${opt.name}</option>`
    ).join("");
  }

  private setupInternalListeners(): void {
    const btns = this.element.querySelectorAll(".tab-btn");
    btns.forEach(btn => {
      btn.addEventListener("click", () => {
        const tab = (btn as HTMLElement).dataset.tab;
        this.element.querySelectorAll(".tab-content").forEach(c => (c as HTMLElement).style.display = "none");
        this.element.querySelector(`#tab-${tab}`)!.setAttribute("style", "display: block;");
        btns.forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
      });
    });

    this.element.querySelector("#btn-resume")!.addEventListener("click", () => this.toggle());

    this.element.querySelector("#sel-renderer")!.addEventListener("change", (e) => {
      this.callbacks.onSetRenderer(parseInt((e.target as HTMLSelectElement).value));
    });

    this.element.querySelector("#chk-minimap")!.addEventListener("change", (e) => {
      this.callbacks.onToggleMinimap((e.target as HTMLInputElement).checked);
    });

    this.element.querySelector("#sel-res")!.addEventListener("change", (e) => {
      const [w, h] = (e.target as HTMLSelectElement).value.split(",").map(Number);
      this.callbacks.onSetResolution(w, h);
    });

    this.element.querySelector("#chk-textured")!.addEventListener("change", (e) => {
      if (this.callbacks.onSetTextured) {
        this.callbacks.onSetTextured((e.target as HTMLInputElement).checked);
      }
    });

    this.element.querySelector("#chk-dithered")!.addEventListener("change", (e) => {
      if (this.callbacks.onSetDithered) {
        this.callbacks.onSetDithered((e.target as HTMLInputElement).checked);
      }
    });

    this.element.querySelector("#chk-always-render")!.addEventListener("change", (e) => {
      if (this.callbacks.onSetAlwaysRender) {
        this.callbacks.onSetAlwaysRender((e.target as HTMLInputElement).checked);
      }
    });

    this.element.querySelector("#rng-clip")!.addEventListener("input", (e) => {
      if (this.callbacks.onSetClippingDistance) {
        this.callbacks.onSetClippingDistance(parseInt((e.target as HTMLInputElement).value));
      }
    });

    this.element.querySelector("#rng-particles")!.addEventListener("input", (e) => {
      if (this.callbacks.onSetMaxParticles) {
        this.callbacks.onSetMaxParticles(parseInt((e.target as HTMLInputElement).value));
      }
    });

    this.element.querySelector("#sel-opt-mode")!.addEventListener("change", (e) => {
      if (this.callbacks.onSetRenderMode) {
        this.callbacks.onSetRenderMode(parseInt((e.target as HTMLSelectElement).value));
      }
    });

    this.element.querySelector("#rng-motion")!.addEventListener("input", (e) => {
      this.callbacks.onSetMotionFeel(parseFloat((e.target as HTMLInputElement).value));
    });

    this.element.querySelector("#rng-sensitivity")!.addEventListener("input", (e) => {
      this.callbacks.onSetMouseSensitivity(parseFloat((e.target as HTMLInputElement).value));
    });

    this.element.querySelector("#btn-toggle-level")!.addEventListener("click", () => {
      this.callbacks.onToggleLevel();
      this.toggle();
    });
  }

  private setupStyles(): void {
    Object.assign(this.element.style, {
      position: "fixed",
      top: "0",
      left: "0",
      width: "100%",
      height: "100%",
      background: "rgba(0,0,0,0.7)",
      display: "none",
      justifyContent: "center",
      alignItems: "center",
      zIndex: "2000",
      fontFamily: "monospace"
    });
  }
}
