import { Node } from "../model/Node.js";
import { Signal } from "../simulation/Signal.js";

export class NotGate extends Node {
  constructor({ id, x = 0, y = 0, width = 1 } = {}) {
    super({ id, type: "NOT", name: "NOT", x, y });

    this.addInput("A", width);
    this.addOutput("OUT", width);
  }

  evaluate() {
    const a = this.inputs[0].signal;
    const out = this.outputs[0].signal;

    const r = Signal.not(a);
    out.set(r.get());
  }
}
