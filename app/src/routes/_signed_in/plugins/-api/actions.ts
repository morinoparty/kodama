import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { callApi } from "@/lib/api";
import { segment } from "@/lib/segment";
import { serverSchema } from "@/lib/servers";
import { staffMiddleware } from "@/lib/staff";
import type { UpdateCheck } from "../-functions/merge";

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
        const result = await callApi<object>(
            data.server,
            `/plugins/mpm/plugins/${segment(data.name)}/${data.action}`,
            `${data.name} の操作`,
            { method: "POST", body, by: context.viewer },
        );

        // 更新系は失敗しても 200 で返り、結果の中に理由が入る。
        // skipped は固定中の連動プラグインを意図どおり飛ばしたもので、失敗ではない
        const failed = [result].flat().find(
            (
                item,
            ): item is {
                success: false;
                pluginName: string;
                errorMessage?: string;
            } =>
                "success" in item &&
                item.success === false &&
                !("skipped" in item && item.skipped),
        );
        if (failed) {
            throw new Error(
                `${failed.pluginName}: ${failed.errorMessage ?? "理由は不明です"}`,
            );
        }
    });
