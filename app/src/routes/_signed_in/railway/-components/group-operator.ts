import type { Group } from "../-api/fetch";
import type { Option } from "./fields";

/** 未所属を表す選択肢の値 */
export const NO_GROUP = "none";

// 国鉄として見せるグループの名前。並びがそのまま表示順。
// AdvanceRailway に区分が無いので名前で決めている。改名したらここも直す
const NATIONAL = [
    "もりもと中央線",
    "もりもと郊外線",
    "もりもと西部線",
    "うみもと線",
    "あつもり環状線",
    "聖花線",
    "神森新線",
    "ぱかぱか高速鉄道ぱかぱか高速ライン(緑草線)",
    "ぷくぷく低速鉄道ぷくぷく低速ライン(緑藻線)",
];

const optionOf = (operator: string) => (group: Group) => ({
    value: group.id,
    label: group.name,
    group: operator,
});

/** 「なし」、国鉄、私鉄 (名前順) の順に並べた選択肢 */
export const groupOptions = (groups: readonly Group[]): Option[] => [
    { value: NO_GROUP, label: "なし" },
    ...NATIONAL.flatMap((name) =>
        groups.filter((group) => group.name === name),
    ).map(optionOf("国鉄")),
    ...groups
        .filter((group) => !NATIONAL.includes(group.name))
        .sort((a, b) => a.name.localeCompare(b.name, "ja"))
        .map(optionOf("私鉄")),
];
