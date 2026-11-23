import { describe, expect, it } from "vitest";
import { resolveCallbackOrigin } from "./payment-origin";

describe("payment return address", () => {
  it("accepts the official site addresses", () => {
    expect(resolveCallbackOrigin("https://www.nileecosystem.com", null)).toBe("https://www.nileecosystem.com");
    expect(resolveCallbackOrigin("https://nileecosystem.com", null)).toBe("https://nileecosystem.com");
  });
  it("accepts the address the request itself reached", () => {
    expect(resolveCallbackOrigin("http://localhost:8080", "http://localhost:8080")).toBe("http://localhost:8080");
  });
  it("refuses any other site, look-alike or path tricks", () => {
    expect(resolveCallbackOrigin("https://evil.example", "https://www.nileecosystem.com")).toBeNull();
    expect(resolveCallbackOrigin("https://www.nileecosystem.com.evil.example", null)).toBeNull();
    expect(resolveCallbackOrigin("https://evil.example/https://www.nileecosystem.com", null)).toBeNull();
    expect(resolveCallbackOrigin("https://www.nileecosystem.com@evil.example", null)).toBeNull();
    expect(resolveCallbackOrigin(undefined, null)).toBeNull();
  });
});
