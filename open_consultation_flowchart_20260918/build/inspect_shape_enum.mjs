import { Presentation } from "@oai/artifact-tool";
const p = Presentation.create({ slideSize: { width: 1280, height: 720 } });
console.log(p.help("enum.*", { search: "ShapeGeometry|LineStyle|PresetShape", include: ["index", "examples", "notes"], maxChars: 30000 }).ndjson);
