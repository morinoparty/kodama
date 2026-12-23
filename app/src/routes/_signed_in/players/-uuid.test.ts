import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_BATCH, parseUuids, registerSchema, uuidSchema } from "./-uuid.ts";

const uuid = "01234567-89ab-cdef-0123-456789abcdef";

test("uuidSchema normalises case and hyphens", () => {
    assert.equal(uuidSchema.parse(` ${uuid.toUpperCase()} `), uuid);
    assert.equal(uuidSchema.parse(uuid.replaceAll("-", "")), uuid);
    for (const bad of ["", "Steve", `${uuid}/..`, uuid.replace("-", "")]) {
        assert.equal(uuidSchema.safeParse(bad).success, false, bad);
    }
});

test("parseUuids splits on newline, comma and space and reports bad values", () => {
    assert.deepEqual(parseUuids(`${uuid}\n\n${uuid},Steve ${uuid}`), {
        uuids: [uuid, uuid, uuid],
        invalid: ["Steve"],
    });
});

test("registerSchema accepts 1 to 100 uuids", () => {
    const ok = (length: number) =>
        registerSchema.safeParse({
            uuids: Array(length).fill(uuid),
            fetch: false,
        }).success;
    assert.deepEqual([0, 1, MAX_BATCH, MAX_BATCH + 1].map(ok), [
        false,
        true,
        true,
        false,
    ]);
});
