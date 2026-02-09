export class Editor {
    constructor({ canvas, circuit, renderer, camera, simulator, factory }) {     
      this.canvas = canvas;
      this.circuit = circuit;
      this.renderer = renderer;
      this.camera = camera;
      this.simulator = simulator;
      this.factory = factory; // function(type)->Node
  
      // state
      this.tool = "SELECT";       // or "AND","OR","NOT","XOR","SRC"
      this.selectedNodeId = null;
  
      this.draggingNode = null;
      this.dragOffset = { x: 0, y: 0 };
  
      this.wiringFromPort = null; // output port being dragged from
      this.wirePreviewTo = null;  // screen coords for preview
  
      this.snap = 14; // grid-ish snap feel

      this.panning = false;
      this.panLast = { x: 0, y: 0 };
      this.spaceDown = false;
      
      this._onKeyUp = (e) => this.onKeyUp(e);
      window.addEventListener("keyup", this._onKeyUp);

      this._onWheel = (e) => this.onWheel(e);
      this.canvas.addEventListener("wheel", this._onWheel, { passive: false });
      
      // bind
      this._onPointerDown = (e) => this.onPointerDown(e);
      this._onPointerMove = (e) => this.onPointerMove(e);
      this._onPointerUp = (e) => this.onPointerUp(e);
      this._onKeyDown = (e) => this.onKeyDown(e);
  
      canvas.addEventListener("pointerdown", this._onPointerDown);
      window.addEventListener("pointermove", this._onPointerMove);
      window.addEventListener("pointerup", this._onPointerUp);
      window.addEventListener("keydown", this._onKeyDown);
  
      canvas.style.touchAction = "none";
    }
  
    destroy() {
      window.removeEventListener("keyup", this._onKeyUp);
      this.canvas.removeEventListener("wheel", this._onWheel);
      this.canvas.removeEventListener("pointerdown", this._onPointerDown);
      window.removeEventListener("pointermove", this._onPointerMove);
      window.removeEventListener("pointerup", this._onPointerUp);
      window.removeEventListener("keydown", this._onKeyDown);
    }
  
    setTool(tool) {
      this.tool = tool;
    }
  
    // ---------- Input ----------
    onKeyDown(e) {
      if (e.key === "Escape") {
        this.tool = "SELECT";
        this.wiringFromPort = null;
        return;
      }
  
      // quick tools
      if (e.key === "1") this.tool = "SRC";
      if (e.key === "2") this.tool = "AND";
      if (e.key === "3") this.tool = "OR";
      if (e.key === "4") this.tool = "NOT";
      if (e.key === "5") this.tool = "XOR";
  
      // delete selected
      if ((e.key === "Delete" || e.key === "Backspace") && this.selectedNodeId) {
        this.circuit.removeNode(this.selectedNodeId);
        this.selectedNodeId = null;
        this.simulator.step();
      }

      if (e.key === " ") this.spaceDown = true;
    }

    onKeyUp(e) {
      if (e.key === " ") this.spaceDown = false;
    }
  
    onPointerDown(e) {
      const p = this.getMouseScreen(e);
      const w = this.camera.screenToWorld(p.x, p.y);

            // Start panning: middle mouse OR Space+Left
      if (e.button === 1 || (this.spaceDown && e.button === 0)) {
        const p = this.getMouseScreen(e);
        this.panning = true;
        this.panLast = { x: p.x, y: p.y };
        this.canvas.setPointerCapture?.(e.pointerId);
        return;
      }
  
      // 1) If clicking a port: start wiring
      const hitPort = this.hitTestPort(p.x, p.y);
      if (hitPort && hitPort.isOutput()) {
        this.wiringFromPort = hitPort;
        this.wirePreviewTo = { x: p.x, y: p.y };
        this.canvas.setPointerCapture?.(e.pointerId);
        return;
      }
  
      // 2) If placing a gate tool: click empty to place
      if (this.tool !== "SELECT") {
        const node = this.factory(this.tool);
        node.x = this.snapTo(w.x);
        node.y = this.snapTo(w.y);
        this.circuit.addNode(node);
        this.selectedNodeId = node.id;
        this.tool = "SELECT"; // auto-return to select (feels nice)
        this.simulator.step();
        return;
      }
  
      // 3) Otherwise: selection/dragging
      const hitNode = this.hitTestNode(p.x, p.y);
      if (hitNode) {
        this.selectedNodeId = hitNode.id;
  
        // click on a Source node to toggle if you click near its center (not a port)
        if (hitNode.type === "SRC") {
          // toggle on click without dragging if they didn't click and move
          this._maybeToggleSource = { node: hitNode, start: { x: p.x, y: p.y } };
        }
  
        this.draggingNode = hitNode;
        this.dragOffset.x = w.x - hitNode.x;
        this.dragOffset.y = w.y - hitNode.y;
  
        this.canvas.setPointerCapture?.(e.pointerId);
      } else {
        this.selectedNodeId = null;
      }
    }
  
    onPointerMove(e) {
      const p = this.getMouseScreen(e);
      const w = this.camera.screenToWorld(p.x, p.y);

      if (this.panning) {
        const p = this.getMouseScreen(e);
        const dx = p.x - this.panLast.x;
        const dy = p.y - this.panLast.y;
        this.panLast = { x: p.x, y: p.y };
        this.camera.panByScreen(dx, dy);
        return;
      }
  
      if (this.wiringFromPort) {
        this.wirePreviewTo = { x: p.x, y: p.y };
        return;
      }
  
      if (this.draggingNode) {
        // if they moved, don't treat it as a toggle click
        if (this._maybeToggleSource) {
          const dx = p.x - this._maybeToggleSource.start.x;
          const dy = p.y - this._maybeToggleSource.start.y;
          if (dx * dx + dy * dy > 16) this._maybeToggleSource = null;
        }
  
        this.draggingNode.x = this.snapTo(w.x - this.dragOffset.x);
        this.draggingNode.y = this.snapTo(w.y - this.dragOffset.y);
      }
    }
  
    onPointerUp(e) {
      if (this.panning) {
        this.panning = false;
        return;
      }
      
      const p = this.getMouseScreen(e);
  
      // finish wiring if in wiring mode
      if (this.wiringFromPort) {
        const target = this.hitTestPort(p.x, p.y);
        if (target && target.isInput() && this.wiringFromPort.canConnectTo(target)) {
          this.circuit.connect(this.wiringFromPort, target);
          this.simulator.step();
        }
        this.wiringFromPort = null;
        this.wirePreviewTo = null;
        return;
      }
  
      // toggle Source if it was a click not drag
      if (this._maybeToggleSource?.node) {
        const src = this._maybeToggleSource.node;
        const out = src.outputs[0];
        const v = out.signal.get();
        out.signal.set(v === 0 ? 1 : 0);
        this.simulator.step();
      }
      this._maybeToggleSource = null;
  
      this.draggingNode = null;
    }

    onWheel(e) {
      e.preventDefault();
      const p = this.getMouseScreen(e);
    
      // Trackpad gives small deltas; wheel gives bigger
      const zoomFactor = e.deltaY < 0 ? 1.08 : 0.92;
      this.camera.zoomAt(p.x, p.y, zoomFactor);
    }    
  
    // ---------- Rendering hook ----------
    render() {
      this.renderer.render(this.circuit);
  
      // draw selection + wire preview overlay
      const ctx = this.renderer.ctx;
      const style = getComputedStyle(document.documentElement);
  
      // selection outline
      if (this.selectedNodeId) {
        const n = this.circuit.getNode(this.selectedNodeId);
        if (n) {
          const s = this.camera.worldToScreen(n.x, n.y);
          ctx.save();
          ctx.strokeStyle = style.getPropertyValue("--wireHot").trim() || "rgba(143,63,82,0.95)";
          ctx.lineWidth = 3;
          ctx.setLineDash([6, 6]);
          ctx.strokeRect(s.x - 4, s.y - 4, n.width + 8, n.height + 8);
          ctx.restore();
        }
      }
  
      // wire preview
      if (this.wiringFromPort && this.wirePreviewTo) {
        const a = this.renderer.getPortAnchor(this.wiringFromPort, true);
        const b = this.wirePreviewTo;
  
        ctx.save();
        ctx.strokeStyle = style.getPropertyValue("--wire").trim() || "#a35f6c";
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 8]);
        ctx.lineCap = "round";
  
        const dx = Math.max(40, Math.abs(b.x - a.x) * 0.5);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.bezierCurveTo(a.x + dx, a.y, b.x - dx, b.y, b.x, b.y);
        ctx.stroke();
        ctx.restore();
      }

      this.canvas.style.cursor = this.panning || this.spaceDown ? "grab" : "default";
    }
  
    // ---------- Hit testing ----------
    getMouseScreen(e) {
      const rect = this.canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }
  
    snapTo(v) {
      return Math.round(v / this.snap) * this.snap;
    }
  
    hitTestNode(sx, sy) {
      // from topmost to bottommost feel: reverse insertion order
      const nodes = [...this.circuit.nodes.values()];
      for (let i = nodes.length - 1; i >= 0; i--) {
        const n = nodes[i];
        const p = this.camera.worldToScreen(n.x, n.y);
        const z = this.camera.zoom;
        if (
          sx >= p.x && sx <= p.x + n.width * z &&
          sy >= p.y && sy <= p.y + n.height * z
        ) return n;
      }
      return null;
    }
  
    hitTestPort(sx, sy) {
      const r = 10; // hit radius
      const nodes = [...this.circuit.nodes.values()];
  
      for (let i = nodes.length - 1; i >= 0; i--) {
        const n = nodes[i];
  
        // inputs
        for (const p of n.inputs) {
          const a = this.renderer.getPortAnchor(p, false);
          const dx = sx - a.x, dy = sy - a.y;
          if (dx * dx + dy * dy <= r * r) return p;
        }
  
        // outputs
        for (const p of n.outputs) {
          const a = this.renderer.getPortAnchor(p, true);
          const dx = sx - a.x, dy = sy - a.y;
          if (dx * dx + dy * dy <= r * r) return p;
        }
      }
  
      return null;
    }
  }
  