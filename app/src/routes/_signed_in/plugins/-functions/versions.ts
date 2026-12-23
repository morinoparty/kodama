import type { PluginRow } from "./merge";

/** 固定ではない指定。更新すると、指定に合う新しいバージョンに変わる */
const isFollowing = (requirement: string) =>
    /^(latest$|sync:|tag:|pattern:)/i.test(requirement);

/** 同期先のプラグイン名。バージョンは同期先に合わせるので、個別には選べない */
export const syncTargetOf = ({ requirement }: PluginRow) =>
    requirement?.match(/^sync:(.+)$/i)?.[1];

/** どう管理しているか。同じ「最新」でも、追従と固定ではこの先の動きが違う */
export const managementOf = (row: PluginRow) => {
    if (!row.managed) return "管理外";
    const { requirement } = row;
    if (!requirement) return row.status === "固定中" ? "固定" : "不明";
    const syncTarget = syncTargetOf(row);
    if (syncTarget) return `${syncTarget} に同期`;
    return isFollowing(requirement)
        ? `${requirement} に追従`
        : `${requirement} に固定`;
};

export interface Choice {
    readonly value: string;
    readonly label: string;
    /** いまの指定に従って更新するだけで、指定は書き換えない */
    readonly keepsRequirement?: boolean;
}

const bare = (version: string) => version.replace(/^v(?=\d)/i, "");

/**
 * 選べるバージョン。`latest` は追従、それ以外は固定になる。
 * 選んでも何も変わらないものは出さない
 */
export const versionChoices = (
    row: PluginRow,
    versions: readonly { readonly raw: string; readonly normalized: string }[],
): Choice[] => {
    const { requirement, target, current, latest, managed } = row;
    const following = requirement ? isFollowing(requirement) : undefined;
    const pinned = following === false || row.status === "固定中";
    const choices: Choice[] = [];

    if (target && following !== false) {
        choices.push({
            value: requirement ?? "latest",
            label: requirement
                ? `${requirement}（追従、いまは ${target}）`
                : `いまの指定のまま更新（${target}）`,
            keepsRequirement: true,
        });
    }
    // 追従に戻せるのは、指定を返す新しい MPM だけ
    if (
        requirement?.toLowerCase() !== "latest" &&
        (!managed || requirement !== undefined)
    ) {
        choices.push({
            value: "latest",
            label:
                managed && latest
                    ? `latest（追従、いまは ${latest}）`
                    : "latest（追従）",
        });
    }

    // 同じバージョン名が何度も返る配布元がある
    const seen = new Set<string>();
    for (const { raw, normalized } of versions) {
        if (seen.has(raw)) continue;
        seen.add(raw);
        // jar が名乗る値は、配布元の表記と違うことがある
        const isCurrent = managed
            ? raw === current
            : current !== null &&
              [bare(raw), normalized].includes(bare(current));
        if (isCurrent && pinned && !target) continue;
        const notes = [
            managed && raw === latest ? "最新" : null,
            isCurrent ? "現在" : null,
        ].filter(Boolean);
        choices.push({
            value: raw,
            label: notes.length > 0 ? `${raw}（${notes.join("、")}）` : raw,
        });
    }
    return choices;
};

/** 最初に選んでおくもの。つなぐときは、入っているバージョンを変えないほうを選ぶ */
export const defaultChoice = (row: PluginRow, choices: readonly Choice[]) =>
    (row.managed
        ? choices.find((choice) => choice.keepsRequirement)
        : choices.find((choice) => choice.label.endsWith("（現在）"))
    )?.value;
