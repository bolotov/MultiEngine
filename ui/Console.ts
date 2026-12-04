import { L, LogLevel } from "../deps.ts";

/**
 * Dirty debug console hooked to the [~] key.
 * Used for tweaking the engine without breaking the flow.
 */
export class Console {
  private element: HTMLDivElement;
  private menuElement: HTMLDivElement;
  private output: HTMLDivElement;
  private isOpen = false;
  private choices: { label: string; cmd: string }[] = [];

  constructor(private onCommand: (cmd: string, args: string[]) => void) {
    this.element = document.createElement("div");
    this.setupStyles();
    this.element.innerHTML = `
      <div id="console-output" style="height: 300px; overflow-y: auto; padding: 15px; background: rgba(0,10,20,0.75); scrollbar-width: thin; border-bottom: 2px solid #00ffcc;"></div>
    `;

    document.body.appendChild(this.element);
    this.output = this.element.querySelector("#console-output") as HTMLDivElement;

    window.addEventListener("keydown", (e) => {
      if (e.key === "Backquote") {
        e.preventDefault();
        this.toggle();
        return;
      }

      if (this.isOpen) {
        if (e.key === "1") {
          e.preventDefault();
          this.showHelp();
        } else {
          const num = parseInt(e.key);
          if (!isNaN(num) && num > 0 && num <= this.choices.length) {
            e.preventDefault();
            this.processChoice(num - 1);
          }
        }
      }
    });

    L.subscribe((msg, level) => {
      this.log(
        msg,
        level === LogLevel.ERROR
          ? "#ff5555"
          : level === LogLevel.WARN
          ? "#ffff55"
          : "#00ffcc"
      );
    });

    this.updateDefaultChoices();
    L.info("Console Ready. Press [~] to toggle, [1] for help.");
  }

  private isHelpVisible = false;

  public setChoices(choices: { label: string; cmd: string }[]): void {
    this.choices = choices;
  }

  private updateDefaultChoices(): void {
    this.setChoices([
      { label: "Toggle Help", cmd: "help" },
      { label: "Cycle Renderer", cmd: "renderer" },
      { label: "Cycle Perspective", cmd: "cycle_iso" },
      { label: "Toggle Math/Game", cmd: "proj" },
      { label: "Toggle Smooth", cmd: "smooth" },
      { label: "Toggle Lab Mode", cmd: "debug" },
      { label: "Single Voxel Test", cmd: "debug_voxel" }
    ]);
  }

  private processChoice(index: number): void {
    const choice = this.choices[index];
    if (choice.cmd === "help") {
      this.toggleHelp();
      return;
    }
    this.onCommand(choice.cmd, []);
  }

  private toggleHelp(): void {
    if (this.isHelpVisible) {
      this.output.innerHTML = "";
      this.isHelpVisible = false;
    } else {
      this.showHelp();
      this.isHelpVisible = true;
    }
  }

  private showHelp(): void {
    this.output.innerHTML = "";
    this.log("--- SYSTEM OVERRIDE: COMMAND REFERENCE ---", "#ffffff");

    const commandsHtml = this.choices
      .map((c, i) => `[${i + 1}] ${c.label}`)
      .join("<br>");

    const helpTable = `
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; width: 100%; font-family: 'Courier New', monospace; font-size: 12px; margin-top: 10px;">
        <div style="border-right: 1px solid #333; padding-right: 10px;">
          <b style="color:#00ffcc">[INPUTS]</b><br>
          W,A,S,D : Movement<br>
          MOUSE   : View / Select<br>
          SPACE   : Vertical Shift<br>
          SHIFT   : Boost<br>
          WHEEL   : Zoom<br>
          E, F    : Interaction
        </div>
        <div>
          <b style="color:#ffcc00">[CMDS]</b><br>
          ${commandsHtml}
        </div>
      </div>
    `;

    const line = document.createElement("div");
    line.innerHTML = helpTable;
    this.output.appendChild(line);
    this.output.scrollTop = this.output.scrollHeight;
  }

  public log(msg: string, color: string = "#00ffcc"): void {
    const line = document.createElement("div");
    line.innerHTML = `<span style="opacity: 0.5;">[${new Date().toLocaleTimeString()}]</span> ${msg}`;
    line.style.color = color;
    line.style.marginBottom = "3px";
    this.output.appendChild(line);
    this.output.scrollTop = this.output.scrollHeight;
  }

  public clear(): void {
    this.output.innerHTML = "";
  }

  public toggle(): void {
    this.isOpen = !this.isOpen;
    this.element.style.display = this.isOpen ? "block" : "none";
  }

  public get isVisible(): boolean {
    return this.isOpen;
  }

  private setupStyles(): void {
    Object.assign(this.element.style, {
      position: "absolute",
      top: "0",
      left: "0",
      width: "100%",
      backgroundColor: "transparent",
      color: "#00ffcc",
      fontFamily: "'Courier New', monospace",
      fontSize: "13px",
      display: "none",
      zIndex: "2000",
      pointerEvents: "none"
    });
  }
}
