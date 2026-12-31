import { expect, it } from "vitest";
import { MESSAGES } from "@/i18n/messages";

it("n'utilise que des clés « groupe.nom »", () => {
  expect(Object.keys(MESSAGES).filter((key) => key.split(".").length !== 2)).toEqual([]);
});
