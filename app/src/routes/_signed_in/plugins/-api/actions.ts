import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { callApi } from "@/lib/api";
import { segment } from "@/lib/segment";
import { serverSchema } from "@/lib/servers";
import { staffMiddleware } from "@/lib/staff";
import type { UpdateCheck } from "../-functions/merge";
import { assertNoStrayJar } from "./lists";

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
