import fs from "node:fs/promises";
import path from "node:path";
import { Presentation, PresentationFile } from "@oai/artifact-tool";

const geoms = ["rect", "textbox", "roundRect", "rightArrow", "triangle", "line", "ellipse", "arc", "pentagon", "downArrow", "leftRightArrow", "upRightArrow", "downRightArrow", "circularArrow"];
const out = path.resolve("ppt_build/geometry-tests");
await fs.mkdir(out, { recursive: true });
for (const geometry of geoms) {
  try {
    const p = Presentation.create({ slideSize: { width: 1280, height: 720 } });
    const s = p.slides.add();
    const sh = s.shapes.add({ geometry, position: { left: 100, top: 100, width: 200, height: 100 }, fill: "#FFFFFF", line: { style: "solid", fill: "#000000", width: 1 } });
    if (geometry === "textbox") {
      sh.text = "测试";
      sh.text.style = { typeface: "Microsoft YaHei", fontSize: 18, bold: true, color: "#000000", alignment: "center", verticalAlignment: "middle", autoFit: "shrinkText", wrap: "square", insets: { top: 2, right: 4, bottom: 2, left: 4 } };
    }
    await (await PresentationFile.exportPptx(p)).save(path.join(out, `${geometry}.pptx`));
    console.log(`PASS ${geometry}`);
  } catch (err) {
    console.log(`FAIL ${geometry}: ${err?.message ?? err}`);
  }
}
