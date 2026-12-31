import { describe, expect, it } from "vitest";
import { addReading, countFillers, emptyCamera, metricsSchema, readFace, summarize } from "@/lib/presence";

function face({ x = 0.5, nose = 0, y = 0.55 } = {}) {
  const points = Array.from({ length: 478 }, () => ({ x, y: 0.5 }));
  points[10] = { x, y: 0.25 };
  points[152] = { x, y: 0.75 };
  points[33] = { x: x - 0.1, y: 0.45 };
  points[263] = { x: x + 0.1, y: 0.45 };
  points[1] = { x: x + nose, y };
  return points;
}

describe("lecture du visage", () => {
  it("reconnaît un visage de face et centré", () => expect(readFace(face(), {})).toMatchObject({ framed: true, looking: true }));
  it("détecte une tête tournée", () => expect(readFace(face({ nose: 0.09 }), {})?.looking).toBe(false));
  it("détecte un regard de côté", () => expect(readFace(face(), { eyeLookOutLeft: 0.8 })?.looking).toBe(false));
  it("détecte un visage hors cadre", () => expect(readFace(face({ x: 0.9 }), {})?.framed).toBe(false));
  it("compte une image sans visage", () => {
    expect(readFace(undefined, {})).toBeNull();
    expect(addReading(emptyCamera(), null, null)).toEqual({ samples: 1, framed: 0, looking: 0, moving: 0 });
  });
  it("compte un mouvement net, pas un tremblement", () => {
    const a = readFace(face(), {});
    expect(addReading(emptyCamera(), readFace(face({ x: 0.505 }), {}), a).moving).toBe(0);
    expect(addReading(emptyCamera(), readFace(face({ x: 0.6 }), {}), a).moving).toBe(1);
  });
});

describe("statistiques du rapport", () => {
  const long = Array.from({ length: 60 }, () => "mot").join(" ");
  it("calcule de vrais pourcentages et le débit", () => {
    const s = summarize(
      [
        { content: long, viaVoice: true, metrics: { seconds: 40, speakingSeconds: 30, camera: { samples: 60, framed: 60, looking: 30, moving: 0 } } },
        { content: long, viaVoice: false, metrics: { seconds: 20, camera: { samples: 40, framed: 40, looking: 20, moving: 0 } } },
      ],
      "FR",
    );
    expect(s).toEqual({ seconds: 30, camera: { looking: 50, framed: 100, moving: 0 }, speech: { wordsPerMinute: 120, fillers: 0 }, tips: ["look"] });
  });
  it("n'invente rien sans mesure suffisante", () => {
    expect(summarize([{ content: long, viaVoice: false, metrics: null }], "FR")).toBeNull();
    expect(summarize([{ content: long, viaVoice: false, metrics: { seconds: 3, camera: { samples: 5, framed: 0, looking: 0, moving: 0 } } }], "FR")?.camera).toBeNull();
  });
  it("compte les hésitations entières seulement", () => expect(countFillers("Euh, je suis, euh, du coup généreux. Genre.", "FR")).toBe(4));
  it("refuse des compteurs incohérents", () => expect(metricsSchema.safeParse({ seconds: 1, camera: { samples: 1, framed: 2, looking: 0, moving: 0 } }).success).toBe(false));
});
