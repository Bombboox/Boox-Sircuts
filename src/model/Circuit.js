import { Wire } from "./Wire.js";

export class Circuit {
  constructor({ id = null, name = "Untitled Circuit" } = {}) {
    this.id = id ?? crypto.randomUUID();
    this.name = name;

    /** @type {Map<string, any>} */
    this.nodes = new Map(); // nodeId -> Node

    /** @type {Set<Wire>} */
    this.wires = new Set();
  }

  addNode(node) {
    if (!node?.id) throw new Error("addNode: node must have an id");
    if (this.nodes.has(node.id)) throw new Error(`Node id already exists: ${node.id}`);
    this.nodes.set(node.id, node);
    return node;
  }

  getNode(id) {
    return this.nodes.get(id) ?? null;
  }

  removeNode(nodeOrId) {
    const node = typeof nodeOrId === "string" ? this.getNode(nodeOrId) : nodeOrId;
    if (!node) return false;

    const ports = [...node.inputs, ...node.outputs];
    for (const p of ports) {
      for (const w of [...p.wires]) {
        this.removeWire(w);
      }
    }

    this.nodes.delete(node.id);
    return true;
  }

  // ---------- Wires ----------
  connect(fromPort, toPort) {
    if (toPort.wires.size > 0) {
      for (const w of [...toPort.wires]) this.removeWire(w);
    }

    const w = new Wire(fromPort, toPort);
    this.wires.add(w);
    return w;
  }

  removeWire(wire) {
    if (!this.wires.has(wire)) return false;
    wire.disconnect();
    this.wires.delete(wire);
    return true;
  }

  clear() {
    for (const w of [...this.wires]) this.removeWire(w);
    this.nodes.clear();
  }

  // ---------- Evaluation Order ----------
  /**
   * Returns nodes in a safe evaluation order for combinational logic.
   * - Sources (no inputs, or inputs not driven) naturally float to front.
   * - Cycles (feedback) will prevent perfect ordering; those nodes will still appear,
   *   but ordering isn't guaranteed to "solve" sequential circuits (that's Simulator's job).
   */
  topologicalOrder() {
    const nodes = [...this.nodes.values()];

    // Build adjacency (driver node -> dependent node)
    const adj = new Map(nodes.map(n => [n.id, new Set()]));
    const indeg = new Map(nodes.map(n => [n.id, 0]));

    for (const w of this.wires) {
      const a = w.output.node.id; // driver
      const b = w.input.node.id;  // consumer
      if (a === b) continue;      // ignore self loops here
      if (!adj.get(a).has(b)) {
        adj.get(a).add(b);
        indeg.set(b, indeg.get(b) + 1);
      }
    }

    // Kahn
    const q = [];
    for (const [id, d] of indeg.entries()) if (d === 0) q.push(id);

    const out = [];
    while (q.length) {
      const id = q.shift();
      out.push(this.nodes.get(id));
      for (const nxt of adj.get(id)) {
        indeg.set(nxt, indeg.get(nxt) - 1);
        if (indeg.get(nxt) === 0) q.push(nxt);
      }
    }

    if (out.length !== nodes.length) {
      const seen = new Set(out.map(n => n.id));
      for (const n of nodes) if (!seen.has(n.id)) out.push(n);
    }

    return out;
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      nodes: [...this.nodes.values()].map(n => n.toJSON()),
      wires: [...this.wires].map(w => ({
        from: { nodeId: w.output.node.id, portName: w.output.name },
        to: { nodeId: w.input.node.id, portName: w.input.name },
      })),
    };
  }
}
