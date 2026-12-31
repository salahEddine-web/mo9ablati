// Copie le moteur MediaPipe dans public/ : il est servi par l'application, pas par un CDN.
import { cpSync, mkdirSync } from "node:fs";

mkdirSync("public/mediapipe", { recursive: true });
for (const file of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"]) {
  cpSync(`node_modules/@mediapipe/tasks-vision/wasm/${file}`, `public/mediapipe/${file}`);
}
