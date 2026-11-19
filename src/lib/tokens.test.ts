import { describe, expect, it } from "vitest";
import { contractView, countrySaleAllowed, networkLabel, waitlistErrorKey, REGION_COUNTRIES } from "./tokens";

describe("public contract display", () => {
  it("shows NOT DEPLOYED by default and never an unpublished address", () => {
    expect(contractView({ contract_status: "not_deployed", contract_public: false, contract_address: null })).toEqual({ kind: "status", status: "not_deployed" });
    expect(contractView({ contract_status: "deployed", contract_public: false, contract_address: "0x" + "a".repeat(40) }).kind).toBe("status");
  });
  it("shows the address only once it is saved and published", () => {
    const address = "0x" + "b".repeat(40);
    expect(contractView({ contract_status: "deployed", contract_public: true, contract_address: address })).toEqual({ kind: "address", address });
  });
});

describe("country token-sale gate", () => {
  it("requires Allowed status plus recorded legal approval with a reference", () => {
    expect(countrySaleAllowed({ status: "allowed", legal_approved: true, legal_reference: "Opinion 12/2027" })).toBe(true);
    expect(countrySaleAllowed({ status: "allowed", legal_approved: false, legal_reference: "Opinion 12/2027" })).toBe(false);
    expect(countrySaleAllowed({ status: "allowed", legal_approved: true, legal_reference: " " })).toBe(false);
  });
  it("never enables sales for Waitlist or Restricted countries", () => {
    expect(countrySaleAllowed({ status: "waitlist", legal_approved: true, legal_reference: "x" })).toBe(false);
    expect(countrySaleAllowed({ status: "blocked", legal_approved: true, legal_reference: "x" })).toBe(false);
  });
});

describe("waitlist", () => {
  it("covers the owner's regions: Europe, Asia, Americas, Africa", () => {
    expect(Object.keys(REGION_COUNTRIES).sort()).toEqual(["africa", "americas", "asia", "europe"]);
  });
  it("explains database refusals", () => {
    expect(waitlistErrorKey("WAITLIST_REGION_CLOSED")).toBe("wlErrClosed");
    expect(waitlistErrorKey("WAITLIST_COUNTRY_RESTRICTED")).toBe("wlErrRestricted");
    expect(waitlistErrorKey("duplicate key value 23505")).toBe("wlErrDuplicate");
  });
});

describe("network label", () => {
  it("reports an empty network as not configured", () => {
    expect(networkLabel("", "BEP-20")).toBeNull();
    expect(networkLabel("bsc", "BEP-20")).toBe("BNB Smart Chain (BEP-20)");
  });
});
