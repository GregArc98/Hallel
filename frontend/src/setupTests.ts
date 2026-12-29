import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// globals: false, então o auto-cleanup do Testing Library não se registra sozinho.
afterEach(cleanup);
