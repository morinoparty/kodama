/**
 * 投票サイトの URL を取り出す。上流は `[Text="…",url="https://…"]` という
 * デバッグ出力のまま返すことがあり、未設定のサイトは `http://VoteURL` になっている
 */
export const parseVoteUrl = (raw: string): string | null => {
    const url = URL.parse(/\burl="([^"]*)"/.exec(raw)?.[1] ?? raw);
    return url && /^https?:$/.test(url.protocol) && url.hostname.includes(".")
        ? url.href
        : null;
};
