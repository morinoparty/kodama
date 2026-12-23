import assert from "node:assert/strict";
import { test } from "node:test";
import type { PluginRow } from "./merge.ts";
import { defaultChoice, managementOf, versionChoices } from "./versions.ts";

const versions = ["2.0.0", "1.9.9", "1.9.9"].map((raw) => ({
    raw,
    normalized: raw,
}));
const row = (over: Partial<PluginRow>): PluginRow => ({
    name: "Foo",
    status: "最新",
    managed: true,
    isLocked: false,
    current: "2.0.0",
    latest: "2.0.0",
    ...over,
});
const labels = (over: Partial<PluginRow>) =>
    versionChoices(row(over), versions).map(({ label }) => label);

test("the same newest version tells following from pinned", () => {
    assert.equal(managementOf(row({ requirement: "latest" })), "latest に追従");
    assert.equal(managementOf(row({ requirement: "2.0.0" })), "2.0.0 に固定");
    assert.equal(managementOf(row({ requirement: "sync:Bar" })), "Bar に同期");
    assert.equal(managementOf(row({})), "不明");
    assert.equal(managementOf(row({ managed: false })), "管理外");
});

test("following latest offers to pin, a pin offers to follow", () => {
    assert.deepEqual(labels({ requirement: "latest" }), [
        "2.0.0（最新、現在）",
        "1.9.9",
    ]);
    assert.deepEqual(labels({ requirement: "2.0.0" }), [
        "latest（追従、いまは 2.0.0）",
        "1.9.9",
    ]);
});

test("an update can follow latest or pin the newest", () => {
    const outdated = row({
        requirement: "latest",
        status: "更新あり",
        current: "1.9.9",
        target: "2.0.0",
    });
    const choices = versionChoices(outdated, versions);
    assert.deepEqual(
        choices.map(({ label }) => label),
        ["latest（追従、いまは 2.0.0）", "2.0.0（最新）", "1.9.9（現在）"],
    );
    assert.equal(choices[0].keepsRequirement, true);
    assert.equal(defaultChoice(outdated, choices), "latest");
});

test("an MPM that hides the requirement never offers latest", () => {
    assert.deepEqual(labels({}), ["2.0.0（最新、現在）", "1.9.9"]);
    assert.deepEqual(
        labels({ status: "更新あり", current: "1.9.9", target: "2.0.0" }),
        ["いまの指定のまま更新（2.0.0）", "2.0.0（最新）", "1.9.9（現在）"],
    );
});

test("connecting keeps the version in place unless told otherwise", () => {
    const unmanaged = row({ managed: false, current: "v1.9.9", latest: null });
    const choices = versionChoices(unmanaged, versions);
    assert.deepEqual(
        choices.map(({ value }) => value),
        ["latest", "2.0.0", "1.9.9"],
    );
    assert.equal(defaultChoice(unmanaged, choices), "1.9.9");
    assert.equal(
        defaultChoice({ ...unmanaged, current: "0.1" }, []),
        undefined,
    );
});
