import { notFound } from "@tanstack/react-router";
import { ApiError, callApi } from "@/lib/api";
import { segment } from "@/lib/segment";

export const BASE = "/plugins/advancerailway";

export interface Point {
    readonly x: number;
    readonly y: number;
    readonly z: number;
}

export interface Group {
    readonly id: string;
    readonly slug: string;
    readonly name: string;
    readonly color: string;
    readonly numberingPrefix?: string | null;
    readonly numberingStart: number;
}

export interface Station {
    readonly id: string;
    readonly slug: string;
    readonly name: string;
    readonly color: string;
    readonly world: string;
    readonly point: Point;
    readonly overrideSize?: number | null;
    readonly numberings: readonly {
        readonly group: string;
        readonly groupName: string;
        readonly numbering?: string | null;
    }[];
}

export interface Railway {
    readonly id: string;
    readonly slug: string;
    readonly group?: string | null;
    readonly groupSlug?: string | null;
    readonly lineType: "UP_DOWN_LINE" | "UP_LINE" | "DOWN_LINE";
    readonly fromStation: string;
    readonly fromStationSlug?: string | null;
    readonly toStation: string;
    readonly toStationSlug?: string | null;
    /** 秒 */
    readonly timeRequired: number;
    readonly world: string;
    readonly startPoint: Point;
    readonly endPoint: Point;
    readonly flags: string;
    readonly lastCheckedAt?: string | null;
}

// 一覧は limit を省くと 100 件で切れる。上限の 500 件ずつ最後まで辿る
const PAGE_SIZE = 500;

async function fetchAll<T>(
    resource: "groups" | "railways" | "stations",
    label: string,
): Promise<T[]> {
    const items: T[] = [];
    for (;;) {
        const response = await callApi<Record<string, T[] | undefined>>(
            "main",
            `${BASE}/${resource}?limit=${PAGE_SIZE}&offset=${items.length}`,
            `${label}の一覧の取得`,
        );
        const page = response[resource] ?? [];
        items.push(...page);
        if (page.length < PAGE_SIZE) return items;
    }
}

async function fetchOne<T>(resource: string, id: string, label: string) {
    try {
        return await callApi<T>(
            "main",
            `${BASE}/${resource}/${segment(id)}`,
            `${label}の取得`,
        );
    } catch (error) {
        if (error instanceof ApiError && error.status === 404) throw notFound();
        throw error;
    }
}

// どのグループにも属さない駅では、numberings が項目ごと省かれる (OpenAPI では必須)
type RawStation = Omit<Station, "numberings"> & Partial<Station>;

const normalizeStation = (station: RawStation): Station => ({
    ...station,
    numberings: station.numberings ?? [],
});

export const fetchGroups = () => fetchAll<Group>("groups", "グループ");
export const fetchRailways = () => fetchAll<Railway>("railways", "路線");
export const fetchStations = async () =>
    (await fetchAll<RawStation>("stations", "駅")).map(normalizeStation);

export const fetchGroup = (id: string) =>
    fetchOne<Group>("groups", id, "グループ");
export const fetchRailway = (id: string) =>
    fetchOne<Railway>("railways", id, "路線");
export const fetchStation = async (id: string) =>
    normalizeStation(await fetchOne<RawStation>("stations", id, "駅"));

/** グループの駅を並び順で返す */
export const fetchGroupStations = async (id: string) => {
    const { stations } = await callApi<{
        stations?: { station: RawStation }[];
    }>("main", `${BASE}/groups/${segment(id)}/stations`, "駅の並びの取得");
    return (stations ?? []).map(({ station }) => normalizeStation(station));
};

/** グループか駅につながる路線 */
export const fetchRailwaysOf = async (
    resource: "groups" | "stations",
    id: string,
) => {
    const { railways } = await callApi<{ railways?: Railway[] }>(
        "main",
        `${BASE}/${resource}/${segment(id)}/railways`,
        "路線の取得",
    );
    return railways ?? [];
};
