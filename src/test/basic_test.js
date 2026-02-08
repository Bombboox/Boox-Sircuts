// src/test/basic_test.js
import { Circuit } from "../model/Circuit.js";
import { Node } from "../model/Node.js";

import { AndGate } from "../gates/AndGate.js";
import { OrGate } from "../gates/OrGate.js";
import { NotGate } from "../gates/NotGate.js";
import { XorGate } from "../gates/XorGate.js";

import { Simulator } from "../simulation/Simulator.js";

// Simple source node: just an output you can set
class Source extends Node {
  constructor(name, width = 1) {
    super({ type: "SRC", name });
    this.out = this.addOutput("OUT", width);
  }
  set(v) {
    this.out.signal.set(v);
  }
}

function logSignal(label, sig) {
  console.log(`${label}: ${sig.toBinaryString()} (${sig.get()})`);
}

function evalCircuit(circuit) {
  for (const node of circuit.topologicalOrder()) {
    node.evaluate();
  }
}

function run1BitTruthTables() {
  console.log("=== 1-bit Truth Tables (Circuit) ===");

  const circuit = new Circuit({ name: "TruthTables" });

  const A = circuit.addNode(new Source("A"));
  const B = circuit.addNode(new Source("B"));

  const AND = circuit.addNode(new AndGate());
  const OR  = circuit.addNode(new OrGate());
  const XOR = circuit.addNode(new XorGate());
  const NOT = circuit.addNode(new NotGate());

  // A,B -> AND/OR/XOR
  circuit.connect(A.out, AND.getInput("A"));
  circuit.connect(B.out, AND.getInput("B"));

  circuit.connect(A.out, OR.getInput("A"));
  circuit.connect(B.out, OR.getInput("B"));

  circuit.connect(A.out, XOR.getInput("A"));
  circuit.connect(B.out, XOR.getInput("B"));

  // NOT(AND)
  circuit.connect(AND.getOutput("OUT"), NOT.getInput("A"));

  const cases = [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1],
  ];

  for (const [a, b] of cases) {
    A.set(a);
    B.set(b);

    evalCircuit(circuit);

    console.log(`A=${a} B=${b}`);
    logSignal(" AND", AND.getOutput("OUT").signal);
    logSignal("  OR", OR.getOutput("OUT").signal);
    logSignal(" XOR", XOR.getOutput("OUT").signal);
    logSignal("NOT(AND)", NOT.getOutput("OUT").signal);
    console.log("---");
  }
}

function run8BitDemo() {
  console.log("=== 8-bit Demo (Circuit) ===");

  const circuit = new Circuit({ name: "XOR8" });

  const A = circuit.addNode(new Source("A8", 8));
  const B = circuit.addNode(new Source("B8", 8));
  const XOR8 = circuit.addNode(new XorGate({ width: 8 }));

  circuit.connect(A.out, XOR8.getInput("A"));
  circuit.connect(B.out, XOR8.getInput("B"));

  A.set(0b10101010);
  B.set(0b11001100);

  evalCircuit(circuit);

  logSignal("A", A.out.signal);
  logSignal("B", B.out.signal);
  logSignal("A XOR B", XOR8.getOutput("OUT").signal);
}

run1BitTruthTables();
run8BitDemo();



