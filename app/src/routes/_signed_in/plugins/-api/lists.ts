import { ApiError, callApi } from "@/lib/api";
import { settle } from "@/lib/loaded";
import { segment } from "@/lib/segment";
import type { ServerName } from "@/lib/servers";
import type { Installed, Managed } from "../-functions/merge";
import {
    availableOf,
    originOf,
    type RepositoryIndex,
    resolveOrigins,
} from "../-functions/origins";

export interface InstalledPlugin extends Installed {
    readonly authors?: string[] | null;
    readonly website?: string | null;
    readonly file?: { readonly name: string } | null;
}

/** 404 を「無い」として扱う。MPM の記録やリポジトリの登録は無いことがある */
export const orNull = <T>(promise: Promise<T>): Promise<T | null> =>
    promise.catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
    });

export const isSame = (a: string | null | undefined, b: string) =>
    a?.toLowerCase() === b.toLowerCase();

/** plugins フォルダにある jar。削除の予約が済んだものは除く */
export const fetchJars = async (server: ServerName) => {
    const jars = await callApi<
        {
            readonly fileName: string;
            readonly pluginName?: string | null;
            readonly pendingDeletion: boolean;
        }[]
    >(server, "/plugins/mpm/jars", "jar の一覧の取得");
    return jars.filter((jar) => !jar.pendingDeletion);
};

/**
 * MPM の記録にあるファイルが無く、代わりに手で置かれた jar があるプラグイン。
 *
 * MPM が入れ替えのときに消すのは記録したファイル名の jar だけなので、このまま更新や
 * 再インストールをすると、同じプラグインの jar が 2 つ並んでしまう
 */
const findStrayJars = async (
    server: ServerName,
    jars: Awaited<ReturnType<typeof fetchJars>>,
) => {
    const entries = await callApi<
        { readonly name: string; readonly status: string }[]
    >(server, "/plugins/mpm/plugins/verify", "jar の検証");
    const found = await Promise.all(
        entries
            // OK と MISMATCH は、記録どおりのファイルがある
            .filter(({ status }) => status !== "OK" && status !== "MISMATCH")
            .map(async ({ name }) => {
                const own = jars.filter((jar) => isSame(jar.pluginName, name));
                if (own.length === 0) return null;
                const record = await orNull(
                    callApi<{
                        readonly download: {
                            readonly fileName?: string | null;
                        };
                    }>(
                        server,
                        `/plugins/mpm/plugins/${segment(name)}/metadata`,
                        "MPM の記録の取得",
                    ),
                );
                const recorded = record?.download.fileName;
                return own.some((jar) => jar.fileName === recorded)
                    ? null
                    : { name, fileName: own[0].fileName };
            }),
    );
    return found.filter((stray) => stray !== null);
};

/** jar が 2 つ並ぶ操作を止める。name を省くと、一括更新の対象をすべて調べる */
export const assertNoStrayJar = async (server: ServerName, name?: string) => {
    const [strays, managed] = await Promise.all([
        fetchJars(server).then((jars) => findStrayJars(server, jars)),
        callApi<Managed[]>(
            server,
            "/plugins/mpm/plugins",
            "MPM のプラグイン一覧の取得",
        ),
    ]);
    const blocking = strays.filter((stray) =>
        name
            ? isSame(stray.name, name)
            : // ロック中のものは一括更新では触られない
              !managed.some((p) => p.isLocked && isSame(p.name, stray.name)),
    );
    if (blocking.length > 0) {
        throw new Error(
            `MPM の記録と違う jar があります (${blocking.map((stray) => stray.fileName).join("、")})。このまま入れると jar が 2 つになるので、先に jar を削除するか、ロックしてください。`,
        );
    }
};

/** 公開されている index.json を読む。第三者のサイトも含むので、トークンは送らない */
const loadIndex = async (url: string): Promise<RepositoryIndex | null> => {
    try {
        const response = await fetch(url, {
            signal: AbortSignal.timeout(5000),
            redirect: "manual",
            cf: { cacheEverything: true, cacheTtl: 600 },
        });
        return response.ok ? await response.json() : null;
    } catch {
        return null;
    }
};

const fetchOrigins = async (server: ServerName) => {
    const repositories = await callApi<
        { readonly type: string; readonly identifier: string }[]
    >(server, "/plugins/mpm/repositories", "リポジトリの取得");
    return resolveOrigins(
        repositories
            .filter(({ type }) => type === "remote")
            .map(({ identifier }) => identifier),
        loadIndex,
    );
};

/** 導入済みの一覧と MPM の一覧。MPM が入っていないサーバーでは全部が管理外になる */
export const fetchLists = async (server: ServerName) => {
    const [installed, managed, disk, origins] = await Promise.all([
        callApi<InstalledPlugin[]>(
            server,
            "/commons/server/plugins",
            "導入済みプラグインの取得",
        ),
        orNull(
            callApi<Managed[]>(
                server,
                "/plugins/mpm/plugins",
                "MPM のプラグイン一覧の取得",
            ),
        ),
        orNull(
            fetchJars(server).then(async (jars) => ({
                jars,
                strays: await findStrayJars(server, jars),
            })),
        ),
        // 補足の情報なので、取れなくても一覧は出す
        settle(fetchOrigins(server)),
    ]);
    const withDisk = <T extends { readonly name: string }>(plugin: T) => ({
        ...plugin,
        hasJar: disk?.jars.some((jar) => isSame(jar.pluginName, plugin.name)),
    });
    return {
        installed: installed.map((plugin) => ({
            ...withDisk(plugin),
            available: origins.ok
                ? availableOf(origins.data, plugin.name)
                : undefined,
        })),
        managed: (managed ?? []).map((plugin) => ({
            ...withDisk(plugin),
            origin: origins.ok ? originOf(origins.data, plugin) : undefined,
            strayJar: disk?.strays.find((stray) =>
                isSame(stray.name, plugin.name),
            )?.fileName,
        })),
    };
};
