import assert from "node:assert/strict";
import { test } from "node:test";
import { selectRows } from "./select-rows.ts";

const rows = [
    { name: "M10", n: 2 },
    { name: "M2", n: null },
    { name: "A1", n: 10 },
];
const columns = [
    { value: (r: (typeof rows)[number]) => r.name },
    { value: (r: (typeof rows)[number]) => r.n },
];
const names = (result: readonly { name: string }[]) =>
    result.map((r) => r.name).join();

test("selectRows filters by every word and sorts with empty values last", () => {
    assert.equal(names(selectRows(rows, columns, "m 1")), "M10");
    assert.equal(
        names(selectRows(rows, columns, "", { index: 0, desc: false })),
        "A1,M2,M10",
    );
    assert.equal(
        names(selectRows(rows, columns, "", { index: 1, desc: true })),
        "A1,M10,M2",
    );
});
