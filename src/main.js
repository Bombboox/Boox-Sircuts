import { Circuit } from "./model/Circuit.js";
import { Camera } from "./editor/Camera.js";
import { Renderer } from "./editor/Renderer.js";
import { Editor } from "./editor/Editor.js";
import { Simulator } from "./simulation/Simulator.js";
import { Palette } from "./ui/Palette.js";

import { AndGate } from "./gates/AndGate.js";
import { OrGate } from "./gates/OrGate.js";
import { NotGate } from "./gates/NotGate.js";
import { XorGate } from "./gates/XorGate.js";
import { Node } from "./model/Node.js";

class Source extends Node {
  constructor(name = "SRC", width = 1) {
    super({ type: "SRC", name, width: 90, height: 50 });
    this.addOutput("OUT", width).signal.set(0);
  }
}

const canvas = document.getElementById("editor");
const paletteEl = document.getElementById("palette");

const camera = new Camera();
const renderer = new Renderer(canvas, camera);

const circuit = new Circuit({ name: "Interactive" });
const sim = new Simulator(circuit);

function factory(type) {
  if (type === "SRC") return new Source("SRC");
  if (type === "AND") return new AndGate();
  if (type === "OR")  return new OrGate();
  if (type === "NOT") return new NotGate();
  if (type === "XOR") return new XorGate();
  throw new Error("Unknown node type: " + type);
}

const editor = new Editor({
  canvas,
  circuit,
  renderer,
  camera,
  simulator: sim,
  factory,
});

if (paletteEl) new Palette(paletteEl, editor);

// render loop
function frame() {
  editor.render();
  requestAnimationFrame(frame);
}
frame();
