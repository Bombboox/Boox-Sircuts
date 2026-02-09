export class Camera {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.zoom = 1;

    this.minZoom = 0.35;
    this.maxZoom = 3.5;
  }

  worldToScreen(wx, wy) {
    return {
      x: (wx - this.x) * this.zoom,
      y: (wy - this.y) * this.zoom,
    };
  }

  screenToWorld(sx, sy) {
    return {
      x: sx / this.zoom + this.x,
      y: sy / this.zoom + this.y,
    };
  }

  clampZoom(z) {
    return Math.max(this.minZoom, Math.min(this.maxZoom, z));
  }

  /**
   * Zoom around a screen point so the world point under the cursor stays put.
   */
  zoomAt(screenX, screenY, zoomFactor) {
    const before = this.screenToWorld(screenX, screenY);

    this.zoom = this.clampZoom(this.zoom * zoomFactor);

    const after = this.screenToWorld(screenX, screenY);

    // Adjust camera to keep cursor-target world point stable
    this.x += before.x - after.x;
    this.y += before.y - after.y;
  }

  panByScreen(dx, dy) {
    // dx,dy in screen pixels -> translate in world
    this.x -= dx / this.zoom;
    this.y -= dy / this.zoom;
  }
}
