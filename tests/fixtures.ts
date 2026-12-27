import { newWall } from "../client/src/model/normalize";
import type { Box } from "../client/src/types";

export function box(id = "box", ...texts: string[]): Box {
  return {
    id, name: "箱",
    notes: texts.map((text, i) => ({ id: `n${i}`, kind: "short" as const, text, color: "yellow" })),
    walls: [{ ...newWall("壁1"), id: "w1" }],
  };
}
export const clone = <T>(v: T): T => structuredClone(v);
