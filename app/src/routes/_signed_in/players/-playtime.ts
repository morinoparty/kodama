export interface DailyPlaytime {
    /** yyyy-MM-dd (日本時間) */
    readonly start: string;
    readonly minutes: number;
}

export type PlaytimeUnit = "day" | "week" | "month";

const COUNT = { day: 30, week: 26, month: 12 } as const;

const DAY = 86_400_000;
const isoDate = (time: number) => new Date(time).toISOString().slice(0, 10);

const keyOf = (time: number, unit: PlaytimeUnit) => {
    if (unit === "month") return isoDate(time).slice(0, 7);
    // 週は月曜始まり
    const back = unit === "week" ? (new Date(time).getUTCDay() + 6) % 7 : 0;
    return isoDate(time - back * DAY);
};

/** `to` までの 1 年分を日・週・月にまとめる。遊んでいない期間も 0 で埋める */
export const groupPlaytime = (
    entries: readonly DailyPlaytime[],
    to: string,
    unit: PlaytimeUnit,
) => {
    const minutes = new Map(entries.map((e) => [e.start, e.minutes]));
    const last = Date.parse(to);
    const groups = new Map<string, number>();
    for (let time = last - 364 * DAY; time <= last; time += DAY) {
        const key = keyOf(time, unit);
        groups.set(
            key,
            (groups.get(key) ?? 0) + (minutes.get(isoDate(time)) ?? 0),
        );
    }
    return [...groups].slice(-COUNT[unit]).map(([key, sum]) => ({
        key,
        minutes: sum,
    }));
};
