import { describe, expect, it } from "vitest";
import { siteFilePath, siteFileUrl, uploadPath, uploadProblem } from "./uploads";

describe("admin uploads", () => {
  it("company and token PDF uploads refuse non-PDF files", () => {
    expect(uploadProblem({ type: "image/png", size: 100 }, "pdf")).toBe("type");
    expect(uploadProblem({ type: "application/pdf", size: 100 }, "pdf")).toBeNull();
  });
  it("accepts a PDF whitepaper up to 25 MB", () => {
    expect(uploadProblem({ type: "application/pdf", size: 25 * 1024 * 1024 }, "document")).toBeNull();
    expect(uploadProblem({ type: "application/pdf", size: 25 * 1024 * 1024 + 1 }, "document")).toBe("size");
  });
  it("refuses PDFs and SVGs as a token logo, and logos over 5 MB", () => {
    expect(uploadProblem({ type: "application/pdf", size: 1000 }, "logo")).toBe("type");
    expect(uploadProblem({ type: "image/svg+xml", size: 1000 }, "logo")).toBe("type");
    expect(uploadProblem({ type: "image/png", size: 5 * 1024 * 1024 + 1 }, "logo")).toBe("size");
    expect(uploadProblem({ type: "image/png", size: 2000 }, "logo")).toBeNull();
  });
  it("refuses executable or unknown files as documents", () => {
    expect(uploadProblem({ type: "text/html", size: 100 }, "document")).toBe("type");
  });
  it("builds a safe storage path from any file name", () => {
    expect(uploadPath("docs", "وایت پیپر NILE v1.PDF", 1, "abc")).toBe("docs/1-abc-nile-v1.pdf");
    expect(uploadPath("../x", "../../evil.pdf", 1, "abc")).toBe("x/1-abc-evil.pdf");
  });
  it("site-file links map back only to safe storage paths", () => {
    expect(siteFilePath(siteFileUrl("documents/1-abc-nile-v1.pdf"))).toBe("documents/1-abc-nile-v1.pdf");
    expect(siteFilePath("/api/public/file/../secret.pdf")).toBeNull();
    expect(siteFilePath("/api/public/file/a/b/c.pdf")).toBeNull();
    expect(siteFilePath("https://example.com/x.pdf")).toBeNull();
  });
});
