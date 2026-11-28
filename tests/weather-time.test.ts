import { describe, expect, it } from "vitest";
import { formatUnixTimeInTimeZone } from "@/lib/weather/time";

describe("IANA timezone formatting", () => {
  it("applies the DST spring-forward transition to UTC instants", () => {
    const beforeJump = Date.UTC(2026, 2, 29, 0, 30) / 1_000;
    const afterJump = Date.UTC(2026, 2, 29, 1, 30) / 1_000;

    expect(formatUnixTimeInTimeZone(beforeJump, "Europe/Berlin", "en-US")).toBe("1:30 AM");
    expect(formatUnixTimeInTimeZone(afterJump, "Europe/Berlin", "en-US")).toBe("3:30 AM");
  });

  it("returns a safe placeholder for invalid timestamps or timezones", () => {
    expect(formatUnixTimeInTimeZone(0, "Asia/Manila")).toBe("—");
    expect(formatUnixTimeInTimeZone(Number.NaN, "Asia/Manila")).toBe("—");
    expect(formatUnixTimeInTimeZone(Date.now() / 1_000, "Invalid/Timezone")).toBe("—");
  });
});
