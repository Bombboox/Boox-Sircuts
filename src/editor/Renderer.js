export class Renderer {
    constructor(canvas, camera) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.camera = camera;
  
      this._resizeObserver = new ResizeObserver(() => this.resizeToCSS());
      this._resizeObserver.observe(canvas);
  
      this.resizeToCSS();
    }
  
    resizeToCSS() {
      const dpr = window.devicePixelRatio || 1;
      const rect = this.canvas.getBoundingClientRect();
  
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
  
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
  
      // Draw in CSS pixels while keeping sharpness
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  
    clear() {
      const ctx = this.ctx;
      const { width, height } = this.canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, width, height);
    }
  
    drawGrid() {
      const ctx = this.ctx;
      const rect = this.canvas.getBoundingClientRect();
  
      const step = 28; // comfy spacing
      ctx.save();
      ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--grid").trim();
      ctx.lineWidth = 1;
  
      // Slight parallax with camera
      const ox = (-this.camera.x * this.camera.zoom) % step;
      const oy = (-this.camera.y * this.camera.zoom) % step;
  
      for (let x = ox; x < rect.width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, rect.height);
        ctx.stroke();
      }
      for (let y = oy; y < rect.height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(rect.width, y);
        ctx.stroke();
      }
  
      ctx.restore();
    }
  
    drawWire(wire) {
      const ctx = this.ctx;
  
      const a = this.getPortAnchor(wire.output, true);
      const b = this.getPortAnchor(wire.input, false);
  
      const wColor = getComputedStyle(document.documentElement).getPropertyValue("--wire").trim();
      const wHot = getComputedStyle(document.documentElement).getPropertyValue("--wireHot").trim();
  
      // “hot” if value has any 1s (and not unknown)
      const sig = wire.output.signal;
      const hot = sig.get() !== null && sig.get() !== 0;
  
      ctx.save();
      ctx.strokeStyle = hot ? wHot : wColor;
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
  
      // Cute smooth curve
      const dx = Math.max(40, Math.abs(b.x - a.x) * 0.5);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.bezierCurveTo(a.x + dx, a.y, b.x - dx, b.y, b.x, b.y);
      ctx.stroke();
  
      ctx.restore();
    }
  
    drawNode(node) {
      const ctx = this.ctx;
      const { x, y } = this.camera.worldToScreen(node.x, node.y);
  
      const nodeFill = getComputedStyle(document.documentElement).getPropertyValue("--node").trim();
      const nodeStroke = getComputedStyle(document.documentElement).getPropertyValue("--nodeStroke").trim();
  
      const w = node.width;
      const h = node.height;
  
      // Card
      ctx.save();
      ctx.fillStyle = nodeFill;
      ctx.strokeStyle = nodeStroke;
      ctx.lineWidth = 2;
  
      this.roundRect(ctx, x, y, w, h, 14);
      ctx.fill();
      ctx.stroke();
  
      // Title
      ctx.fillStyle = "#3b2b2d";
      ctx.font = "600 13px ui-sans-serif, system-ui";
      ctx.fillText(node.name ?? node.type, x + 10, y + 18);
  
      // Ports
      this.drawPorts(node);
  
      ctx.restore();
    }
  
    drawPorts(node) {
      const ctx = this.ctx;
  
      const left = node.inputs;
      const right = node.outputs;
  
      // Inputs on left edge
      for (let i = 0; i < left.length; i++) {
        const p = left[i];
        const pos = this.getPortAnchor(p, false);
        this.drawPortDot(pos.x, pos.y, p);
        this.drawPortLabel(pos.x + 10, pos.y + 4, p.name);
      }
  
      // Outputs on right edge
      for (let i = 0; i < right.length; i++) {
        const p = right[i];
        const pos = this.getPortAnchor(p, true);
        this.drawPortDot(pos.x, pos.y, p);
        this.drawSignalValue(pos.x + 10, pos.y + 4, p.signal);
        this.drawPortLabel(pos.x - 42, pos.y + 4, p.name, "right");
      }
    }
  
    drawPortDot(x, y, port) {
      const ctx = this.ctx;
      const nodeStroke = getComputedStyle(document.documentElement).getPropertyValue("--nodeStroke").trim();
  
      const sig = port.signal;
      const hot = sig.get() !== null && sig.get() !== 0;
  
      ctx.save();
      ctx.fillStyle = hot ? "rgba(143,63,82,0.95)" : "rgba(185,138,146,0.9)";
      ctx.strokeStyle = nodeStroke;
      ctx.lineWidth = 2;
  
      ctx.beginPath();
      ctx.arc(x, y, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
  
      ctx.restore();
    }
  
    drawPortLabel(x, y, text, align = "left") {
      const ctx = this.ctx;
      ctx.save();
      ctx.fillStyle = "rgba(59,43,45,0.8)";
      ctx.font = "12px ui-sans-serif, system-ui";
      ctx.textAlign = align;
      ctx.fillText(text, x, y);
      ctx.restore();
    }
  
    drawSignalValue(x, y, signal) {
      const ctx = this.ctx;
      ctx.save();
      ctx.fillStyle = "rgba(111,85,90,0.9)";
      ctx.font = "11px ui-sans-serif, system-ui";
      ctx.fillText(signal.toBinaryString(), x, y);
      ctx.restore();
    }
  
    getPortAnchor(port, isOutputSide) {
      const n = port.node;
      const idx = (isOutputSide ? n.outputs : n.inputs).indexOf(port);
      const count = (isOutputSide ? n.outputs : n.inputs).length;
  
      const spacing = n.height / (count + 1);
      const localY = (idx + 1) * spacing;
  
      const localX = isOutputSide ? n.width : 0;
  
      const w = this.camera.worldToScreen(n.x + localX, n.y + localY);
      return w;
    }
  
    roundRect(ctx, x, y, w, h, r) {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }
  
    render(circuit) {
      this.clear();
      this.drawGrid();
  
      // Wires behind nodes
      for (const w of circuit.wires) this.drawWire(w);
  
      // Nodes on top
      for (const n of circuit.nodes.values()) this.drawNode(n);
    }
  }
  