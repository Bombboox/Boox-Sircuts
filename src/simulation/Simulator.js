export class Simulator {
    constructor(circuit, { maxIterations = 50 } = {}) {
      this.circuit = circuit;
      this.maxIterations = maxIterations;
  
      this.running = false;
      this._rafId = null;

      this.lastIterations = 0;
      this.lastChanged = 0;
    }
  
    stepOnce() {
      const order = this.circuit.topologicalOrder();
  
      let changedCount = 0;
  
      for (const node of order) {
        const before = node.outputs.map(p => p.signal.get());
  
        node.evaluate();
  
        for (let i = 0; i < node.outputs.length; i++) {
          const after = node.outputs[i].signal.get();
          if (after !== before[i]) changedCount++;
        }
      }
  
      this.lastChanged = changedCount;
      return changedCount;
    }
  
    runUntilStable() {
      let iterations = 0;
      let changed = 0;
  
      for (iterations = 1; iterations <= this.maxIterations; iterations++) {
        changed = this.stepOnce();
        if (changed === 0) {
          this.lastIterations = iterations;
          return { stable: true, iterations, changed };
        }
      }
  
      this.lastIterations = this.maxIterations;
      return { stable: false, iterations: this.maxIterations, changed };
    }
  
    step() {
      return this.runUntilStable();
    }

    start({ settleEveryFrame = true } = {}) {
      if (this.running) return;
      this.running = true;
  
      const loop = () => {
        if (!this.running) return;
  
        if (settleEveryFrame) this.runUntilStable();
        else this.stepOnce();
  
        this._rafId = requestAnimationFrame(loop);
      };
  
      this._rafId = requestAnimationFrame(loop);
    }
  
    stop() {
      this.running = false;
      if (this._rafId !== null) cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }
  