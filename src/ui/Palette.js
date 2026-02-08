export class Palette {
    constructor(container, editor) {
      this.container = container;
      this.editor = editor;
  
      const items = [
        ["SRC", "Source (1)"],
        ["AND", "AND (2)"],
        ["OR",  "OR (3)"],
        ["NOT", "NOT (4)"],
        ["XOR", "XOR (5)"],
      ];
  
      for (const [tool, label] of items) {
        const btn = document.createElement("button");
        btn.textContent = label;
        btn.addEventListener("click", () => editor.setTool(tool));
        container.appendChild(btn);
      }
    }
  }
  