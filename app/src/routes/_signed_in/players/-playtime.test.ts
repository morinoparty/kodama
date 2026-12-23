import assert from "node:assert/strict";
import { test } from "node:test";
import { groupPlaytime } from "./-playtime.ts";

const entries = [
    { start: "2026-11-30", minutes: 5 },
    { start: "2026-12-20", minutes: 10 },
    { start: "2026-12-21", minutes: 20 },
    { start: "2026-12-23", minutes: 40 },
];

test("groupPlaytime fills gaps and sums by day, Monday-based week and month", () => {
    const day = groupPlaytime(entries, "2026-12-23", "day");
    assert.equal(day.length, 30);
    assert.deepEqual(day.at(-1), { key: "2026-12-23", minutes: 40 });
    assert.deepEqual(day.at(-2), { key: "2026-12-22", minutes: 0 });

    const week = groupPlaytime(entries, "2026-12-23", "week");
    assert.equal(week.length, 26);
    assert.deepEqual(week.slice(-2), [
        { key: "2026-12-14", minutes: 10 },
        { key: "2026-12-21", minutes: 60 },
    ]);

    const month = groupPlaytime(entries, "2026-12-23", "month");
    assert.equal(month.length, 12);
    assert.deepEqual(month.slice(-2), [
        { key: "2026-11", minutes: 5 },
        { key: "2026-12", minutes: 70 },
    ]);
});
