import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { Letra } from "./Letra";

test("O título da seção sai uma vez só, mesmo com duas estrofes", () => {
  const { container } = render(<Letra texto={"[Verso]\nE\nLinha um\n\nA\nLinha dois"} />);
  expect(container.querySelectorAll(".secao-cifra")).toHaveLength(1);
  expect(container.querySelectorAll(".estrofe")).toHaveLength(2);
});
