const dateTime = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
});

/** ISO 8601 の文字列かエポックミリ秒を、日本時間で表示する。値が無ければ「—」 */
export const formatDateTime = (value: string | number | null | undefined) => {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : dateTime.format(date);
};

export const formatNumber = (value: number) => value.toLocaleString("ja-JP");

/** 分を「12時間34分」にする */
export const formatMinutes = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const rest = Math.floor(minutes % 60);
    return hours > 0 ? `${formatNumber(hours)}時間${rest}分` : `${rest}分`;
};

export const formatPoint = (point: { x: number; y: number; z: number }) =>
    [point.x, point.y, point.z].map((v) => Math.round(v)).join(", ");

/** `<gold>名前</gold>` のような MiniMessage の装飾を外す */
export const plainText = (text: string) =>
    text.replace(/<[!/]?[a-z_#][^<>]*>/gi, "").trim();
