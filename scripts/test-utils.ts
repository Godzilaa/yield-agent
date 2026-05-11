import { describe, it, expect } from "vitest";
import { clamp, formatUsd, formatPct } from "../lib/utils.js";
import { getRiskConfig, createAgentState } from "../configs/settings.js";

describe("utils", () => {
  it("formatUsd formats correctly", () => {
    expect(formatUsd(1234.56)).toBe("$1,234.56");
    expect(formatUsd(0)).toBe("$0.00");
  });

  it("clamp constrains values", () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(clamp(15, 0, 10)).toBe(10);
  });
});

describe("configs", () => {
  it("getRiskConfig returns valid config", () => {
    const config = getRiskConfig();
    expect(config.maxLeverage).toBeGreaterThan(0);
    expect(config.maxLeverage).toBeLessThanOrEqual(100);
    expect(config.maxPositionPct).toBeGreaterThan(0);
    expect(config.maxPositionPct).toBeLessThanOrEqual(1);
    expect(config.maxDailyLoss).toBeLessThan(0);
  });

  it("createAgentState initializes correctly", () => {
    const state = createAgentState();
    expect(state.initialized).toBe(false);
    expect(state.openPositions).toEqual([]);
    expect(state.dailyPnL).toBe(0);
    expect(state.totalPnL).toBe(0);
  });
});
