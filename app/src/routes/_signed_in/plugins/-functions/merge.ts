export interface Installed {
    readonly name: string;
    readonly version: string;
    readonly description?: string | null;
    /** false なら読み込まれているだけで、jar はもう無い */
    readonly hasJar?: boolean;
    readonly available?: Available;
}

/** 管理外のプラグインと同じ名前で、MPM のリポジトリに載っている定義 */
export interface Available {
    readonly name: string;
    readonly origin?: string;
}

export interface Managed {
    readonly name: string;
    readonly currentVersion?: string | null;
    readonly latestVersion?: string | null;
    readonly isLocked: boolean;
    readonly description?: string | null;
    readonly repository?: {
        readonly type: string;
        readonly id: string;
    } | null;
    /** 定義が載っている MPM のリポジトリ。`mpm:grid` や `moripa:utils` */
    readonly origin?: string;
    readonly hasJar?: boolean;
    /** MPM の記録と違う、手で置かれた jar のファイル名 */
    readonly strayJar?: string;
}

/** 更新チェックの結果。一部のプラグインだけ失敗しうる */
export interface UpdateCheck {
    readonly outdated: readonly {
        readonly name: string;
        readonly currentVersion: string;
        /** 配布元にある最新 */
        readonly latestVersion: string;
        /** 更新すると実際に入るバージョン。固定中なら固定したバージョンになる */
        readonly targetVersion: string;
        readonly needsUpdate: boolean;
        readonly hasNewerUpstream: boolean;
        /** mpm.json の指定。返さない古い MPM がある */
        readonly versionRequirement?: string | null;
    }[];
    readonly errors: readonly {
        readonly name: string;
        readonly errorMessage: string;
    }[];
}

export type Status =
    | "管理外"
    | "未導入"
    | "再起動待ち"
    | "記録と違う"
    | "ロック中"
    | "確認失敗"
    | "未確認"
    | "更新あり"
    | "固定中"
    | "最新";

export interface PluginRow {
    readonly name: string;
    readonly status: Status;
    readonly managed: boolean;
    /** `latest`、`sync:名前`、`tag:beta`、固定したバージョンなど。分からなければ undefined */
    readonly requirement?: string;
    readonly available?: Available;
    readonly isLocked: boolean;
    readonly strayJar?: string;
    readonly origin?: string;
    /** jar が無ければ null */
    readonly current: string | null;
    readonly latest?: string | null;
    /** 更新があるときだけ、更新後のバージョン */
    readonly target?: string;
    /** 更新チェックに失敗した理由 */
    readonly error?: string;
    readonly description?: string | null;
}

// MPM 自身も名前の大文字小文字を区別せずに突き合わせている
const find = <T extends { readonly name: string }>(
    items: readonly T[] | undefined,
    name: string,
) => items?.find((item) => item.name.toLowerCase() === name.toLowerCase());

const managedRow = (
    plugin: Managed,
    jar: Installed | undefined,
    checked: UpdateCheck | undefined,
): PluginRow => {
    const check = find(checked?.outdated, plugin.name);
    const error = find(checked?.errors, plugin.name)?.errorMessage;

    const status = (): Status => {
        if (plugin.strayJar) return "記録と違う";
        if (!jar) return plugin.hasJar ? "再起動待ち" : "未導入";
        if (plugin.hasJar === false) return "再起動待ち";
        if (plugin.isLocked) return "ロック中";
        // MPM の記録値はバージョンの固定を反映しないので、チェックが取れるまで更新の有無は言わない
        if (!check) return error ? "確認失敗" : "未確認";
        if (check.needsUpdate) return "更新あり";
        return check.hasNewerUpstream ? "固定中" : "最新";
    };

    return {
        name: plugin.name,
        status: status(),
        managed: true,
        requirement: check?.versionRequirement ?? undefined,
        isLocked: plugin.isLocked,
        strayJar: plugin.strayJar,
        origin: plugin.origin,
        // jar が名乗る値は表記が違い (`1.7.3-b131` など) 最新と見比べられないので、MPM の記録を出す
        // 手で置かれた jar のときだけは、記録のほうが間違っている
        current: plugin.strayJar
            ? (jar?.version ?? null)
            : jar
              ? (check?.currentVersion ?? plugin.currentVersion ?? jar.version)
              : null,
        latest: check?.latestVersion ?? plugin.latestVersion,
        target:
            check?.needsUpdate && !plugin.strayJar
                ? check.targetVersion
                : undefined,
        error: check ? undefined : error,
        description: plugin.description ?? jar?.description,
    };
};

/**
 * 導入済みの一覧に MPM の一覧と更新チェックを重ねる。
 * MPM にだけ載っていて jar が無いものも、末尾に残す
 */
export const mergePlugins = (
    installed: readonly Installed[],
    managed: readonly Managed[],
    checked?: UpdateCheck,
): PluginRow[] => [
    ...installed.map((jar): PluginRow => {
        const plugin = find(managed, jar.name);
        return plugin
            ? managedRow(plugin, jar, checked)
            : {
                  name: jar.name,
                  status: jar.hasJar === false ? "再起動待ち" : "管理外",
                  managed: false,
                  available: jar.available,
                  isLocked: false,
                  current: jar.version,
                  description: jar.description,
              };
    }),
    ...managed
        .filter((plugin) => !find(installed, plugin.name))
        .map((plugin) => managedRow(plugin, undefined, checked)),
];
