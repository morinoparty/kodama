import assert from "node:assert/strict";
import { test } from "node:test";
import { changedKeys, moveItem, toCreateBody, toPatchBody } from "./schema.ts";

const point = { x: 1, y: 2, z: 3 };

test("a patch holds only changed fields and always sends unset", () => {
    const before = { slug: "a", name: "A", numberingPrefix: "AA" };
    const renamed = { ...before, name: "B" };
    assert.deepEqual(toPatchBody(renamed, changedKeys(before, renamed)), {
        name: "B",
        unset: [],
    });
    const cleared = { ...before, numberingPrefix: null };
    assert.deepEqual(toPatchBody(cleared, changedKeys(before, cleared)), {
        unset: ["numberingPrefix"],
    });
    assert.throws(() => toPatchBody(before, []));
    assert.throws(() => toPatchBody({ color: null }, ["color"]));
});

test("changing one trace field sends all three", () => {
    const values = {
        slug: "a",
        startPoint: point,
        endPoint: point,
        flags: "N",
    };
    assert.deepEqual(toPatchBody(values, ["flags"]), {
        startPoint: point,
        endPoint: point,
        flags: "N",
        unset: [],
    });
});

test("create drops empty fields", () => {
    assert.deepEqual(toCreateBody({ slug: "a", color: null }), { slug: "a" });
});

test("moveItem moves one item and ignores moves out of range", () => {
    assert.deepEqual(moveItem(["a", "b", "c"], 0, 2), ["b", "c", "a"]);
    assert.deepEqual(moveItem(["a", "b"], 0, -1), ["a", "b"]);
    assert.deepEqual(moveItem(["a", "b"], 1, 2), ["a", "b"]);
});
