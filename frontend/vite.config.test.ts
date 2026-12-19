import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const config = readFileSync("vite.config.ts", "utf8");

test("O PWA guarda fonte e ícones para funcionar sem internet", () => {
  expect(config).toMatch(/globPatterns:\s*\[[^\]]*woff2[^\]]*\]/);
});

test("O manifesto usa o verde da igreja", () => {
  expect(config).toMatch(/theme_color:\s*"#037751"/);
});
