import assert from "node:assert/strict";
import { test } from "node:test";
import {
    availableOf,
    originOf,
    type RepositoryIndex,
    resolveOrigins,
} from "./origins.ts";

const MPM = "https://mpm.example.com/paper/index.json";
const GRID = "https://mpm.example.com/paper/channel/grid/index.json";
const UTILS = "https://utils.example.com/mpm/paper/index.json";
const FISHING = "https://fishing.example.com/mpm/paper/index.json";

const plugins = (...names: string[]) =>
    Object.fromEntries(
        names.map((name) => [
            name,
            { repositories: [{ type: "github", id: `Org/${name}` }] },
        ]),
    );
const managed = (name: string, id = `org/${name}`) => ({
    name,
    repository: { type: "GITHUB", id },
});
const resolve = (roots: string[], indexes: Record<string, RepositoryIndex>) =>
    resolveOrigins(roots, async (url) => indexes[url] ?? null);

test("the name in the index is shown, or its host without one", async () => {
    const origins = await resolve([MPM, UTILS], {
        [MPM]: { children: [{ index: GRID }] },
        [GRID]: { name: "mpm:grid", plugins: plugins("Vault") },
        [UTILS]: {
            name: "moripa:utils",
            plugins: plugins("Utils"),
            children: [{ index: FISHING }],
        },
        // 互いにリンクしていても止まる
        [FISHING]: {
            plugins: plugins("Fishing"),
            children: [{ index: UTILS }],
        },
    });
    assert.equal(originOf(origins, managed("Vault")), "mpm:grid");
    assert.equal(originOf(origins, managed("Utils")), "moripa:utils");
    assert.equal(originOf(origins, managed("Fishing")), "fishing.example.com");
});

test("the first source and the shallower index win", async () => {
    const origins = await resolve([MPM, UTILS], {
        [MPM]: {
            name: "mpm",
            plugins: plugins("A"),
            children: [{ index: GRID }],
        },
        [GRID]: { name: "mpm:grid", plugins: plugins("A", "B") },
        [UTILS]: { plugins: plugins("B") },
    });
    assert.equal(originOf(origins, managed("A")), "mpm");
    assert.equal(originOf(origins, managed("B")), "mpm:grid");
});

test("unreachable indexes and mismatched records give no origin", async () => {
    const origins = await resolve([MPM], {
        [MPM]: {
            plugins: plugins("A"),
            children: [{ index: GRID }, { index: "http://plain.example.com" }],
        },
    });
    assert.equal(originOf(origins, managed("A", "other/A")), undefined);
    assert.equal(originOf(origins, managed("B")), undefined);
});

test("an unmanaged plugin finds its definition under the name in the index", async () => {
    const origins = await resolve([GRID], {
        [GRID]: { name: "mpm:grid", plugins: plugins("Vault") },
    });
    assert.deepEqual(availableOf(origins, "vault"), {
        name: "Vault",
        origin: "mpm:grid",
    });
    assert.equal(availableOf(origins, "Other"), undefined);
});
