import { callApi } from "@/lib/api";

export interface Ticket {
    readonly id: number;
    readonly server: string;
    readonly playerUuid: string;
    readonly playerName: string;
    readonly location: {
        readonly world: string;
        readonly x: number;
        readonly y: number;
        readonly z: number;
    };
    readonly categoryId: string;
    readonly categoryName?: string | null;
    readonly content: string;
    readonly status: string;
    readonly closeReason?: string | null;
    readonly createdAt: string;
}

/** カーソル式の一覧を最後のページまで読む。古い順で返る */
export async function fetchAllPages<T>(
    path: string,
    key: "tickets" | "comments",
    label: string,
): Promise<T[]> {
    const items: T[] = [];
    // 200 は moripautils が 1 ページに返す上限
    const query = new URLSearchParams({ limit: "200" });
    while (true) {
        // チケットは全サーバーで共有なので、どこから読んでも同じ
        const page = await callApi<
            Record<typeof key, T[]> & {
                hasMore: boolean;
                nextCursor?: number | null;
            }
        >("main", `${path}?${query}`, label);
        items.push(...page[key]);
        if (!page.hasMore || page.nextCursor == null) return items;
        query.set("cursor", String(page.nextCursor));
    }
}
