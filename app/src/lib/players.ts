import { env } from "cloudflare:workers";

/**
 * UUID から名前を引く。mc-api に登録のないプレイヤーは結果に入らない。
 * 名前は補助情報なので、mc-api が落ちていても空で続ける
 */
export async function lookupNames(
    uuids: readonly (string | null | undefined)[],
): Promise<Record<string, string>> {
    const ids = [...new Set(uuids.filter((id): id is string => !!id))];
    const names: Record<string, string> = {};
    // mc-api の lookup は 1 回 100 件まで
    const chunks = Array.from({ length: Math.ceil(ids.length / 100) }, (_, i) =>
        ids.slice(i * 100, (i + 1) * 100),
    );
    await Promise.all(
        chunks.map(async (chunk) => {
            const response = await fetch(
                `${env.MC_API_URL}/v1/players/lookup`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ ids: chunk }),
                },
            ).catch(() => null);
            if (!response?.ok) return;
            const { players } = (await response.json()) as {
                players: Record<string, { name: string | null } | null>;
            };
            for (const [id, player] of Object.entries(players)) {
                if (player?.name) names[id] = player.name;
            }
        }),
    );
    return names;
}
