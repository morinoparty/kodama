import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { callApi } from "@/lib/api";
import { segment } from "@/lib/segment";
import { staffMiddleware, type Viewer } from "@/lib/staff";
import { BASE, fetchGroupStations } from "./fetch";
import {
    groupSchema,
    railwaySchema,
    stationSchema,
    toCreateBody,
    toPatchBody,
} from "./schema";

/** id が null なら新規作成。更新は slug も書き換わるので必ず UUID で指定する */
const input = <T extends z.ZodType>(values: T) =>
    z.object({
        id: z.uuid().nullable(),
        changed: z.array(z.string()),
        values,
    });

async function save(
    resource: "groups" | "railways" | "stations",
    label: string,
    data: {
        id: string | null;
        changed: string[];
        values: Record<string, unknown>;
    },
    by: Viewer,
) {
    if (data.id) {
        await callApi(
            "main",
            `${BASE}/${resource}/${segment(data.id)}`,
            `${label}の変更`,
            {
                method: "PATCH",
                body: toPatchBody(data.values, data.changed),
                by,
            },
        );
    } else {
        await callApi("main", `${BASE}/${resource}`, `${label}の作成`, {
            method: "POST",
            body: toCreateBody(data.values),
            by,
        });
    }
}

export const saveGroup = createServerFn({ method: "POST" })
    .middleware([staffMiddleware])
    .validator(input(groupSchema))
    .handler(({ data, context }) =>
        save("groups", "グループ", data, context.viewer),
    );

export const saveStation = createServerFn({ method: "POST" })
    .middleware([staffMiddleware])
    .validator(input(stationSchema))
    .handler(({ data, context }) =>
        save("stations", "駅", data, context.viewer),
    );

export const saveRailway = createServerFn({ method: "POST" })
    .middleware([staffMiddleware])
    .validator(input(railwaySchema))
    .handler(({ data, context }) =>
        save("railways", "路線", data, context.viewer),
    );

export const removeItem = createServerFn({ method: "POST" })
    .middleware([staffMiddleware])
    .validator(
        z.object({
            resource: z.enum(["groups", "railways", "stations"]),
            id: z.uuid(),
        }),
    )
    .handler(async ({ data, context }) => {
        await callApi(
            "main",
            `${BASE}/${data.resource}/${segment(data.id)}`,
            "削除",
            { method: "DELETE", by: context.viewer },
        );
    });

/**
 * グループの駅の並びをまるごと置き換える (1 件ずつ動かす API は無い)。
 * 編集を始めたときの並びから変わっていたら、ほかの人の変更を消さないよう止める
 */
export const replaceGroupStations = createServerFn({ method: "POST" })
    .middleware([staffMiddleware])
    .validator(
        z.object({
            id: z.uuid(),
            before: z.array(z.uuid()),
            after: z.array(z.uuid()),
        }),
    )
    .handler(async ({ data, context }) => {
        const current = await fetchGroupStations(data.id);
        if (current.map(({ id }) => id).join() !== data.before.join()) {
            throw new Error(
                "ほかの人が並びを変えています。ページを読み込み直してください。",
            );
        }
        await callApi(
            "main",
            `${BASE}/groups/${segment(data.id)}/stations`,
            "駅の並びの変更",
            {
                method: "PUT",
                body: { stations: data.after },
                by: context.viewer,
            },
        );
    });
