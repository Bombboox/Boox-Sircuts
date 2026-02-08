// src/model/Node.js
import { Port } from "./Port.js";

export class Node {
  constructor({
    id,
    type = "Node",
    name = type,
    x = 0,
    y = 0,
    width = 80,
    height = 50,
  } = {}) {
    this.id = id ?? crypto.randomUUID();
    this.type = type;
    this.name = name;

    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;

    /** @type {Port[]} */
    this.inputs = [];
    /** @type {Port[]} */
    this.outputs = [];
  }

  addInput(name, width = 1) {
    const p = new Port({ node: this, name, direction: "in", width });
    this.inputs.push(p);
    return p;
  }

  addOutput(name, width = 1) {
    const p = new Port({ node: this, name, direction: "out", width });
    this.outputs.push(p);
    return p;
  }

  getInput(name) {
    return this.inputs.find(p => p.name === name) ?? null;
  }

  getOutput(name) {
    return this.outputs.find(p => p.name === name) ?? null;
  }

  evaluate() {
    
  }

  containsPoint(px, py) {
    return (
      px >= this.x &&
      px <= this.x + this.width &&
      py >= this.y &&
      py <= this.y + this.height
    );
  }

  moveBy(dx, dy) {
    this.x += dx;
    this.y += dy;
  }

  toJSON() {
    return {
      id: this.id,
      type: this.type,
      name: this.name,
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
      inputs: this.inputs.map(p => ({ name: p.name, width: p.width })),
      outputs: this.outputs.map(p => ({ name: p.name, width: p.width })),
    };
  }
}
