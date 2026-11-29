import { describe, expect, it } from "vitest";
import { receiptFileError } from "./receipts";

describe("receipt upload rules", () => {
  it("accepts a JPG under 5 MB", () => expect(receiptFileError({ type: "image/jpeg", size: 1_000_000 })).toBeNull());
  it("accepts a PDF receipt", () => expect(receiptFileError({ type: "application/pdf", size: 200_000 })).toBeNull());
  it("rejects files over 5 MB", () => expect(receiptFileError({ type: "image/png", size: 5 * 1024 * 1024 + 1 })).toBe("receiptSize"));
  it("rejects other file types", () => expect(receiptFileError({ type: "text/html", size: 100 })).toBe("receiptType"));
});
