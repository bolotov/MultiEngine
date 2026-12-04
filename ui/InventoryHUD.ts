/**
 * Tactical HUD displaying current item state and environment info.
 */
export class InventoryHUD {
  private element: HTMLDivElement;

  constructor() {
    this.element = document.createElement("div");
    this.setupStyles();
    document.body.appendChild(this.element);
    this.update("Empty Hand", "Ready");
  }

  public update(itemName: string, status: string, highlight?: string): void {
    this.element.innerHTML = `
      <div style="font-weight: bold; border-bottom: 1px solid #aaa; margin-bottom: 5px;">TACTICAL INVENTORY</div>
      <div>Hand: <span style="color: #fff;">${itemName}</span></div>
      <div>Status: <span style="color: #0f0;">${status}</span></div>
      ${highlight ? `<div style="margin-top: 5px; border-top: 1px dashed #555; padding-top: 5px;">Look At: <span style="color: #ff0;">${highlight}</span></div>` : ""}
    `;
  }

  private setupStyles(): void {
    Object.assign(this.element.style, {
      position: "absolute",
      bottom: "20px",
      left: "50%",
      transform: "translateX(-50%)",
      backgroundColor: "rgba(0,0,0,0.7)",
      color: "#aaa",
      padding: "10px",
      borderRadius: "5px",
      border: "1px solid #444",
      fontFamily: "monospace",
      minWidth: "200px",
      pointerEvents: "none"
    });
  }
}
