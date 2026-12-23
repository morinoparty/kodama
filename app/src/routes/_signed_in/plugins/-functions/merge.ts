export interface Installed {
    readonly name: string;
    readonly version: string;
    readonly description?: string | null;
}

export interface Managed {
    readonly name: string;
    readonly currentVersion?: string | null;
    readonly latestVersion?: string | null;
    readonly isLocked: boolean;
    readonly description?: string | null;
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
    }[];
    readonly errors: readonly {
        readonly name: string;
        readonly errorMessage: string;
    }[];
}

export type Status =
    | "管理外"
    | "未導入"
    | "ロック中"
    | "確認失敗"
    | "未確認"
    | "更新あり"
    | "固定中"
    | "最新";

export interface PluginRow {
    readonly name: string;
    readonly status: Status;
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
        if (!jar) return "未導入";
        if (plugin.isLocked) return "ロック中";
        // MPM の記録値はバージョンの固定を反映しないので、チェックが取れるまで更新の有無は言わない
        if (!check) return error ? "確認失敗" : "未確認";
        if (check.needsUpdate) return "更新あり";
        return check.hasNewerUpstream ? "固定中" : "最新";
    };

    return {
        name: plugin.name,
        status: status(),
        // jar が名乗る値は表記が違い (`1.7.3-b131` など) 最新と見比べられないので、MPM の記録を出す
        current: jar
            ? (check?.currentVersion ?? plugin.currentVersion ?? jar.version)
            : null,
        latest: check?.latestVersion ?? plugin.latestVersion,
        target: check?.needsUpdate ? check.targetVersion : undefined,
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
                  status: "管理外",
                  current: jar.version,
                  description: jar.description,
              };
    }),
    ...managed
        .filter((plugin) => !find(installed, plugin.name))
        .map((plugin) => managedRow(plugin, undefined, checked)),
];
