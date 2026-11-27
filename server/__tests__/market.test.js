const { isMarketOpen } = require("../helpers/market");

const at = (iso) => isMarketOpen(new Date(iso));

describe("isMarketOpen", () => {
  // November: New York is on standard time, UTC-5.
  test("winter: opens at 09:30 and closes at 16:00 New York time", () => {
    expect(at("2026-11-25T14:29:00Z")).toBe(false); // Wed 09:29
    expect(at("2026-11-25T14:30:00Z")).toBe(true); // Wed 09:30
    expect(at("2026-11-25T20:59:00Z")).toBe(true); // Wed 15:59
    expect(at("2026-11-25T21:00:00Z")).toBe(false); // Wed 16:00
  });

  // July: New York is on daylight saving time, UTC-4, so the same hours are one hour earlier in UTC.
  test("summer: the same New York hours during daylight saving time", () => {
    expect(at("2026-07-15T13:29:00Z")).toBe(false); // Wed 09:29
    expect(at("2026-07-15T13:30:00Z")).toBe(true); // Wed 09:30
    expect(at("2026-07-15T19:59:00Z")).toBe(true); // Wed 15:59
    expect(at("2026-07-15T20:00:00Z")).toBe(false); // Wed 16:00
  });

  test("closed on Saturday and Sunday", () => {
    expect(at("2026-11-28T15:00:00Z")).toBe(false); // Sat 10:00
    expect(at("2026-11-29T15:00:00Z")).toBe(false); // Sun 10:00
  });

  test("uses the New York day, not the UTC day", () => {
    expect(at("2026-11-30T00:30:00Z")).toBe(false); // Monday in UTC, Sunday 19:30 in New York
    expect(at("2026-11-28T01:00:00Z")).toBe(false); // Saturday in UTC, Friday 20:00 in New York
  });
});
