/** MPM のリポジトリが配る index.json のうち、ここで使う部分 */
export interface RepositoryIndex {
    readonly plugins?: Readonly<
        Record<
            string,
            {
                readonly repositories?: readonly {
                    readonly type: string;
                    readonly id: string;
                }[];
            }
        >
    >;
    readonly children?: readonly { readonly index: string }[];
}

interface Origin {
    /** `mpm:grid` や `utils/fishing` のような、たどった経路 */
    readonly label: string;
    readonly repositories: readonly string[];
}

// MPM の RepositoryGraphResolver と同じ上限
const MAX_DEPTH = 5;
const MAX_NODES = 50;

const repositoryKey = (repository: {
    readonly type: string;
    readonly id: string;
}) => `${repository.type}:${repository.id}`.toLowerCase();

/** 同じホストのチャンネルは `:`、別のホストへのリンクは `/` でつなぐ */
const labelOf = (url: string, parent?: { url: string; label: string }) => {
    const { host, pathname } = new URL(url);
    const channel = pathname.match(/\/channel\/([^/]+)\//)?.[1];
    const site = host.split(".")[0];
    const own = channel ? `${site}:${channel}` : site;
    if (!parent) return own;
    return new URL(parent.url).host === host
        ? channel
            ? `${parent.label}:${channel}`
            : parent.label
        : `${parent.label}/${own}`;
};

/**
 * どのリポジトリの定義が使われるかを、MPM と同じ順でたどって求める。
 * ルートは設定の順、その中は幅優先で、同じ名前は先に見つけたほうが勝つ。
 *
 * shortcut: リンクの allowedSources は見ない。同じ名前を別の配布元で定義する子が現れたら対応する
 */
export const resolveOrigins = async (
    roots: readonly string[],
    load: (url: string) => Promise<RepositoryIndex | null>,
): Promise<Map<string, Origin>> => {
    const graphs = await Promise.all(
        roots.map(async (root) => {
            const found = new Map<string, Origin>();
            const seen = new Set([root]);
            let level = [{ url: root, label: labelOf(root) }];
            for (let depth = 0; level.length > 0; depth++) {
                const indexes = await Promise.all(
                    level.map(({ url }) => load(url)),
                );
                const next: typeof level = [];
                for (const [i, node] of level.entries()) {
                    for (const [name, plugin] of Object.entries(
                        indexes[i]?.plugins ?? {},
                    )) {
                        if (found.has(name)) continue;
                        found.set(name, {
                            label: node.label,
                            repositories: (plugin.repositories ?? []).map(
                                repositoryKey,
                            ),
                        });
                    }
                    if (depth === MAX_DEPTH) continue;
                    for (const { index: url } of indexes[i]?.children ?? []) {
                        if (
                            seen.has(url) ||
                            seen.size >= MAX_NODES ||
                            !URL.canParse(url) ||
                            !url.startsWith("https://")
                        ) {
                            continue;
                        }
                        seen.add(url);
                        next.push({ url, label: labelOf(url, node) });
                    }
                }
                level = next;
            }
            return found;
        }),
    );
    // Map は後から入れた値が勝つので、優先順の低いほうから重ねる
    return new Map(graphs.reverse().flatMap((graph) => [...graph]));
};

/**
 * プラグインの出どころ。サーバー内のローカルリポジトリの定義は外から読めないので、
 * MPM の記録と配布元が食い違うときは、当て推量をせずに undefined を返す
 */
export const originOf = (
    origins: ReadonlyMap<string, Origin>,
    plugin: {
        readonly name: string;
        readonly repository?: {
            readonly type: string;
            readonly id: string;
        } | null;
    },
) => {
    const origin = origins.get(plugin.name);
    return origin &&
        plugin.repository &&
        origin.repositories.includes(repositoryKey(plugin.repository))
        ? origin.label
        : undefined;
};
