import { ApiError, callApi } from "@/lib/api";
import type { ServerName } from "@/lib/servers";
import type { Installed, Managed } from "../-functions/merge";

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

/** 導入済みの一覧と MPM の一覧。MPM が入っていないサーバーでは全部が管理外になる */
export const fetchLists = async (server: ServerName) => {
    const [installed, managed] = await Promise.all([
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
    ]);
    return { installed, managed: managed ?? [] };
};
