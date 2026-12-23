import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { callApi } from "@/lib/api";
import { settle } from "@/lib/loaded";
import { segment } from "@/lib/segment";
import { serverSchema } from "@/lib/servers";
import { staffMiddleware } from "@/lib/staff";
import type { UpdateCheck } from "../-functions/merge";
import { assertNoStrayJar, fetchJars, isSame } from "./lists";

/** 配布元に問い合わせ直すので、サーバーによっては 10 秒ほどかかる */
export const checkUpdates = createServerFn()
    .middleware([staffMiddleware])
    .validator(serverSchema)
    .handler(({ data }) =>
        callApi<UpdateCheck>(
            data,
            "/plugins/mpm/plugins/outdated",
            "更新の確認",
        ),
    );

export interface Version {
    readonly raw: string;
    readonly normalized: string;
}

export const getVersions = createServerFn()
    .middleware([staffMiddleware])
    .validator(z.object({ server: serverSchema, name: z.string().min(1) }))
    .handler(({ data }) =>
        callApi<Version[]>(
            data.server,
            `/plugins/mpm/plugins/${segment(data.name)}/versions`,
            "バージョン一覧の取得",
        ),
    );

interface UpdateResult {
    readonly pluginName: string;
    readonly success: boolean;
    readonly skipped: boolean;
    readonly errorMessage?: string | null;
}

const target = z.object({ server: serverSchema, name: z.string().min(1) });

/** プラグイン 1 つへの操作 */
export const runPluginAction = createServerFn({ method: "POST" })
    .middleware([staffMiddleware])
    .validator(
        z.discriminatedUnion("action", [
            target.extend({
                action: z.enum([
                    "update",
                    "lock",
                    "unlock",
                    "install",
                    "uninstall",
                ]),
            }),
            target.extend({
                action: z.enum(["add", "version"]),
                version: z.string().trim().min(1),
            }),
        ]),
    )
    .handler(async ({ data, context }) => {
        const body =
            data.action === "add"
                ? { version: data.version }
                : data.action === "version"
                  ? {
                        version: data.version,
                        force: false,
                        skipIntegrity: false,
                    }
                  : undefined;
        if (["update", "install", "version"].includes(data.action)) {
            await assertNoStrayJar(data.server, data.name);
        }
        const result = await callApi<object>(
            data.server,
            `/plugins/mpm/plugins/${segment(data.name)}/${data.action}`,
            `${data.name} の操作`,
            { method: "POST", body, by: context.viewer },
        );

        // 更新系は失敗しても 200 で返り、結果の中に理由が入る。連動する更新だけが失敗したときは、
        // success が true のまま errorMessage が付くことがある。
        // skipped は固定中の連動プラグインを意図どおり飛ばしたもので、失敗ではない
        const items = [result]
            .flat()
            .filter((item): item is UpdateResult => "success" in item);
        const failed = items.filter(
            (item) => !item.skipped && (!item.success || item.errorMessage),
        );
        if (failed.length > 0) {
            const done = items.filter((item) => item.success);
            throw new Error(
                [
                    ...done.map(
                        (item) => `${item.pluginName} は変わりました。`,
                    ),
                    ...failed.map(
                        (item) =>
                            `${item.pluginName}: ${item.errorMessage ?? "理由は不明です"}`,
                    ),
                ].join(" "),
            );
        }
    });

/**
 * 手で置かれたプラグインを MPM につなぐ。登録して MPM の jar を入れ、最後に前の jar を消す。
 * 途中で失敗しても uninstall では戻さない。前の jar まで消えてしまう
 */
export const connectPlugin = createServerFn({ method: "POST" })
    .middleware([staffMiddleware])
    .validator(target.extend({ version: z.string().trim().min(1) }))
    .handler(async ({ data: { server, name, version }, context }) => {
        const path = `/plugins/mpm/plugins/${segment(name)}`;
        const by = context.viewer;
        const before = (await fetchJars(server)).filter((jar) =>
            isSame(jar.pluginName, name),
        );

        await callApi(server, `${path}/add`, `${name} の登録`, {
            method: "POST",
            body: { version },
            by,
        });
        const installed = await settle(
            callApi(server, `${path}/install`, `${name} のインストール`, {
                method: "POST",
                by,
            }),
        );
        if (!installed.ok) {
            throw new Error(
                `MPM への登録だけ済みました。前の jar はそのままです。${installed.error}`,
            );
        }

        const cleaned = await settle(
            (async () => {
                const { download } = await callApi<{
                    readonly download: { readonly fileName?: string | null };
                }>(server, `${path}/metadata`, "MPM の記録の取得");
                if (!download.fileName) {
                    throw new Error("新しい jar の名前が分かりません。");
                }
                for (const { fileName } of before) {
                    if (fileName === download.fileName) continue;
                    await callApi(
                        server,
                        `/plugins/mpm/jars/${segment(fileName)}`,
                        `${fileName} の削除`,
                        { method: "DELETE", by },
                    );
                }
            })(),
        );
        if (!cleaned.ok) {
            throw new Error(
                `MPM の jar は入りましたが、前の jar が残っているかもしれません。再起動の前に「jar」で確かめてください。${cleaned.error}`,
            );
        }
    });
