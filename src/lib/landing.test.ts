import { describe, expect, it } from "vitest";
import { orderSections, youtubeEmbed, HOME_SECTIONS } from "./landing";

describe("homepage section order", () => {
  it("defaults to the owner's exact order", () => {
    expect(orderSections([], HOME_SECTIONS)).toEqual(["hero", "token", "docs", "market", "store", "news", "cta"]);
  });
  it("excludes investment even when old saved sections are visible", () => {
    expect(orderSections([{ key: "plans", sort: 0, visible: true }, { key: "staking", sort: 1, visible: true }], HOME_SECTIONS)).not.toEqual(expect.arrayContaining(["plans", "staking"]));
  });
  it("hides sections the admin switched off", () => {
    const rows = HOME_SECTIONS.map((key, i) => ({ key, sort: i, visible: key !== "news" }));
    expect(orderSections(rows, HOME_SECTIONS)).not.toContain("news");
  });
  it("follows the admin's sort", () => {
    const rows = [{ key: "cta", sort: 0, visible: true }, ...HOME_SECTIONS.filter((k) => k !== "cta").map((key, i) => ({ key, sort: i + 1, visible: true }))];
    expect(orderSections(rows, HOME_SECTIONS)[0]).toBe("cta");
  });
});

describe("YouTube links", () => {
  it("embeds single videos", () => {
    expect(youtubeEmbed("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(youtubeEmbed("https://youtu.be/dQw4w9WgXcQ")).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
  });
  it("does not embed a channel link", () => {
    expect(youtubeEmbed("https://youtube.com/@nilecosystem")).toBeNull();
  });
});

describe("token contract address", () => {
  it("accepts only 0x + 40 hex characters (BEP-20)", async () => {
    const { isEvmAddress } = await import("./landing");
    expect(isEvmAddress("0x1209b48eE202CB4A517926e36C12Aa0D861E85fF")).toBe(true);
    expect(isEvmAddress("0x1209b48eE202CB4A517926e36C12Aa0D861E85f")).toBe(false);
    expect(isEvmAddress("TGsgMWhRoxjWZb187A6hxTtSaavTEyQtdZ")).toBe(false);
  });
  it("links to BscScan for the BSC network", async () => {
    const { bscScanUrl } = await import("./landing");
    expect(bscScanUrl("0xabc")).toBe("https://bscscan.com/token/0xabc");
  });
});
