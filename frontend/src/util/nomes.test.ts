import { expect, test } from "vitest";
import { iniciais, primeiroNome } from "./nomes";

test("iniciais pega o primeiro e o último nome", () => {
  expect(iniciais("Ana Beatriz Souza")).toBe("AS");
  expect(iniciais("  lia ")).toBe("L");
  expect(iniciais("")).toBe("");
});

test("primeiroNome ignora espaços", () => {
  expect(primeiroNome("  Caio Dias")).toBe("Caio");
});
