import { Signal } from "../simulation/Signal.js";

export class Port {
  constructor({
    node,
    name,
    direction,     // "in" or "out" 
    width = 1
  }) {
    this.node = node;
    this.name = name;
    this.direction = direction;
    this.width = width;

    this.signal = new Signal(width);
    this.wires = new Set();
  }

  isInput() {
    return this.direction === "in";
  }

  isOutput() {
    return this.direction === "out";
  }

  canConnectTo(other) {
    if (this.direction === other.direction) return false;
    if (this.width !== other.width) return false;
    return true;
  }

  connect(wire) {
    this.wires.add(wire);
  }

  disconnect(wire) {
    this.wires.delete(wire);
  }

  setValue(value) {
    if (this.isInput()) return;
    this.signal.set(value);
  }

  getValue() {
    return this.signal.value;
  }
}
