/** MPM のリポジトリが配る index.json のうち、ここで使う部分 */
export interface RepositoryIndex {
    /** `mpm:grid` や `moripa:utils` のような、リポジトリの名前 */
    readonly name?: string;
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

/** 定義が載っている MPM のリポジトリ */
export interface Repository {
    /** `mpm:grid` や `moripa:utils` */
    readonly label: string;
    /** index.json の場所 */
    readonly url: string;
    /** 設定にあるリポジトリからここまでの名前の並び。複数の設定からたどれることがある */
    readonly paths: readonly (readonly string[])[];
}

interface Origin extends Repository {
    /** index に載っている名前。MPM に渡すときは、この表記でないと見つからない */
    readonly name: string;
    readonly repositories: readonly string[];
}

// MPM の RepositoryGraphResolver と同じ上限
const MAX_DEPTH = 5;
const MAX_NODES = 50;

const repositoryKey = (repository: {
    readonly type: string;
    readonly id: string;
}) => `${repository.type}:${repository.id}`.toLowerCase();

/** 名前を書いていないリポジトリは、ホスト名で見分ける */
const labelOf = (url: string, index: RepositoryIndex | null) =>
    typeof index?.name === "string" && index.name
        ? index.name
        : new URL(url).host;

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
            const found = new Map<string, Omit<Origin, "paths">>();
            const paths = new Map<string, readonly string[]>();
            const seen = new Set([root]);
            let level = [{ url: root, parents: [] as readonly string[] }];
            for (let depth = 0; level.length > 0; depth++) {
                const indexes = await Promise.all(
                    level.map(({ url }) => load(url)),
                );
                const next: typeof level = [];
                for (const [i, { url: node, parents }] of level.entries()) {
                    const label = labelOf(node, indexes[i]);
                    const path = [...parents, label];
                    paths.set(node, path);
                    for (const [name, plugin] of Object.entries(
                        indexes[i]?.plugins ?? {},
                    )) {
                        if (found.has(name)) continue;
                        found.set(name, {
                            name,
                            label,
                            url: node,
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
                        next.push({ url, parents: path });
                    }
                }
                level = next;
            }
            return { found, paths };
        }),
    );
    // Map は後から入れた値が勝つので、優先順の低いほうから重ねる
    return new Map(
        [...graphs].reverse().flatMap(({ found }) =>
            [...found].map(([name, origin]): [string, Origin] => [
                name,
                {
                    ...origin,
                    paths: graphs.flatMap(({ paths }) => {
                        const path = paths.get(origin.url);
                        return path ? [path] : [];
                    }),
                },
            ]),
        ),
    );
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
): Repository | undefined => {
    const origin = origins.get(plugin.name);
    return origin &&
        plugin.repository &&
        origin.repositories.includes(repositoryKey(plugin.repository))
        ? { label: origin.label, url: origin.url, paths: origin.paths }
        : undefined;
};

/** 管理外のプラグインと同じ名前の定義。MPM の adopt と同じく、大文字小文字は区別しない */
export const availableOf = (
    origins: ReadonlyMap<string, Origin>,
    pluginName: string,
) => {
    const key = pluginName.toLowerCase();
    const origin = [...origins.values()].find(
        ({ name }) => name.toLowerCase() === key,
    );
    return (
        origin && {
            name: origin.name,
            origin: {
                label: origin.label,
                url: origin.url,
                paths: origin.paths,
            },
        }
    );
};

/** 配布元のページ。type は MPM が返す名前 (`MODRINTH` など) */
export const projectUrl = (type: string, id: string) => {
    switch (type.toLowerCase()) {
        case "modrinth":
            return `https://modrinth.com/project/${id}`;
        case "github":
            return `https://github.com/${id}`;
        case "spigotmc":
            return `https://www.spigotmc.org/resources/${id}`;
        case "hangar":
            return `https://hangar.papermc.io/${id}`;
    }
};
