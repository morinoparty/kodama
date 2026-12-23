import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { segment } from "./segment.ts";

const src = path.resolve(import.meta.dirname, "..");

// ログイン前後の判定そのものに使うもの。サービストークンには触れない
const PUBLIC = ["lib/staff.ts", "routes/auth/sign-in/index.tsx"];

test("every server function is guarded by staffMiddleware", () => {
    const files = globSync("**/*.{ts,tsx}", { cwd: src }).filter(
        (file) => !file.endsWith(".test.ts") && !PUBLIC.includes(file),
    );
    let count = 0;
    for (const file of files) {
        const calls = readFileSync(path.join(src, file), "utf8")
            .split(/createServerFn\(/)
            .slice(1);
        for (const call of calls) {
            count++;
            assert.match(
                call,
                /^[^)]*\)\s*\.middleware\(\[staffMiddleware\]\)/,
                `${file}: createServerFn(...) must be followed by .middleware([staffMiddleware])`,
            );
        }
    }
    assert.ok(count > 0, "no server functions found");
});

test("segment keeps a value inside one path segment", () => {
    assert.equal(segment("a/b?c"), "a%2Fb%3Fc");
    assert.throws(() => segment(".."));
    assert.throws(() => segment(""));
});
