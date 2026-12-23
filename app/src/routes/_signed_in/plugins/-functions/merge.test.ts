import assert from "node:assert/strict";
import { test } from "node:test";
import { mergePlugins } from "./merge.ts";

const jar = (name: string, version = "jar-version") => ({ name, version });
const managed = (name: string, isLocked = false) => ({
    name,
    isLocked,
    currentVersion: "1.0",
    latestVersion: "recorded",
});
const check = (name: string, targetVersion: string, latestVersion: string) => ({
    name,
    currentVersion: "1.0",
    targetVersion,
    latestVersion,
    needsUpdate: targetVersion !== "1.0",
    hasNewerUpstream: latestVersion !== "1.0",
});

const only = (...args: Parameters<typeof mergePlugins>) => {
    const rows = mergePlugins(...args);
    assert.equal(rows.length, 1);
    return rows[0];
};

test("the update check decides the target, matched case-insensitively", () => {
    const row = only([jar("foo")], [managed("Foo")], {
        outdated: [check("FOO", "1.1", "2.0")],
        errors: [],
    });
    assert.equal(row.name, "Foo");
    assert.equal(row.status, "更新あり");
    assert.equal(row.current, "1.0");
    assert.equal(row.target, "1.1");
    assert.equal(row.latest, "2.0");
});

test("a pinned plugin behind upstream is not an update", () => {
    const row = only([jar("Foo")], [managed("Foo")], {
        outdated: [check("Foo", "1.0", "2.0")],
        errors: [],
    });
    assert.equal(row.status, "固定中");
    assert.equal(row.target, undefined);
    assert.equal(row.latest, "2.0");
});

test("locked wins over an available update", () => {
    const row = only([jar("Foo")], [managed("Foo", true)], {
        outdated: [check("Foo", "2.0", "2.0")],
        errors: [],
    });
    assert.equal(row.status, "ロック中");
});

test("without a check the recorded latest never claims an update", () => {
    const row = only([jar("Foo")], [managed("Foo")]);
    assert.equal(row.status, "未確認");
    assert.equal(row.latest, "recorded");
});

test("a failed check keeps its reason", () => {
    const row = only([jar("Foo")], [managed("Foo")], {
        outdated: [],
        errors: [{ name: "Foo", errorMessage: "timeout" }],
    });
    assert.equal(row.status, "確認失敗");
    assert.equal(row.error, "timeout");
});

test("unmanaged jars and managed plugins without a jar are both kept", () => {
    const [unmanaged, missing] = mergePlugins([jar("Bar")], [managed("Foo")]);
    assert.equal(unmanaged.status, "管理外");
    assert.equal(unmanaged.current, "jar-version");
    assert.equal(missing.name, "Foo");
    assert.equal(missing.status, "未導入");
    assert.equal(missing.current, null);
});

test("a hand-placed jar shows its own version and offers no update", () => {
    const row = only(
        [jar("Foo", "3.0")],
        [{ ...managed("Foo", true), hasJar: true, strayJar: "Foo-3.0.jar" }],
        { outdated: [check("Foo", "2.0", "2.0")], errors: [] },
    );
    assert.equal(row.status, "記録と違う");
    assert.equal(row.current, "3.0");
    assert.equal(row.target, undefined);
    assert.equal(row.isLocked, true);
});

test("jars that differ from what is loaded wait for a restart", () => {
    const [removed, added] = mergePlugins(
        [{ ...jar("Bar"), hasJar: false }],
        [{ ...managed("Foo"), hasJar: true }],
    );
    assert.equal(removed.status, "再起動待ち");
    assert.equal(added.status, "再起動待ち");
});
