import { describe, expect, it } from "vitest";
import { isAllowedOrigin } from "@/lib/request-origin";
describe("Origem das mutações", () => {
  it("aceita origem exata e aliases locais somente em desenvolvimento", () => {
    expect(isAllowedOrigin("http://localhost:3000", "http://localhost:3000", false)).toBe(true);
    expect(isAllowedOrigin("http://127.0.0.1:3000", "http://localhost:3000", true)).toBe(true);
    expect(isAllowedOrigin("http://[::1]:3000", "http://localhost:3000", true)).toBe(true);
    expect(isAllowedOrigin("http://127.0.0.1:3000", "http://localhost:3000", false)).toBe(false);
  });
  it.each([
    null,
    "null",
    "https://evil.example",
    "http://localhost:3100",
    "https://localhost:3000",
    "http://localhost.evil.example:3000",
    "http://127.0.0.2:3000",
    "http://localhost:3000/path",
    "http://user@localhost:3000",
  ])("recusa origem não autorizada: %s", (origin) => {
    expect(isAllowedOrigin(origin, "http://localhost:3000", true)).toBe(false);
  });
});
