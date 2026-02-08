import { Node } from "../model/Node.js";
import { Signal } from "../simulation/Signal.js";

export class XorGate extends Node {
  constructor({ id, x = 0, y = 0, width = 1 } = {}) {
    super({ id, type: "XOR", name: "XOR", x, y });

    this.addInput("A", width);
    this.addInput("B", width);
    this.addOutput("OUT", width);
  }

  evaluate() {
    const a = this.inputs[0].signal;
    const b = this.inputs[1].signal;
    const out = this.outputs[0].signal;

    const r = Signal.xor(a, b);
    out.set(r.get());
  }
}
