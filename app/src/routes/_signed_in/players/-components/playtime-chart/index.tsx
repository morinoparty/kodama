import { useState } from "react";
import { css } from "styled-system/css";
import { PillFilter } from "@/components/page";
import { Note, Panel } from "@/components/panel";
import { formatMinutes } from "@/lib/format";
import {
    type DailyPlaytime,
    groupPlaytime,
    type PlaytimeUnit,
} from "../../-playtime";

const UNITS = [
    { value: "day", label: "日" },
    { value: "week", label: "週" },
    { value: "month", label: "月" },
] as const satisfies readonly { value: PlaytimeUnit; label: string }[];

const chartStyle = css({
    display: "flex",
    height: "240px",
    pt: "8",
    pb: "6",
});

const columnStyle = css({
    position: "relative",
    flex: "1",
    display: "flex",
    alignItems: "flex-end",
    px: "1px",
    borderBottomWidth: "2px",
    borderColor: "leaf.300",
    _hover: { bg: "leaf.200", "& [data-tip]": { opacity: "1" } },
});

const barStyle = css({
    width: "full",
    maxWidth: "10",
    mx: "auto",
    borderTopRadius: "4px",
    bg: "leaf.600",
});

// 透明でも読み上げられるので、ツールチップと読み上げ用の文字を兼ねる
const tipStyle = css({
    position: "absolute",
    bottom: "100%",
    zIndex: "1",
    px: "3",
    py: "1",
    borderRadius: "full",
    bg: "leaf.600",
    color: "leaf.50",
    textStyle: "xs",
    fontWeight: "bold",
    whiteSpace: "nowrap",
    opacity: "0",
    pointerEvents: "none",
    "&[data-tip=start]": { left: "0" },
    "&[data-tip=end]": { right: "0" },
});

const tickStyle = css({
    position: "absolute",
    top: "calc(100% + 6px)",
    right: "0",
    textStyle: "xs",
    color: "fg.muted",
    whiteSpace: "nowrap",
});

const dateLabel = (key: string, unit: PlaytimeUnit) => {
    const [year, month, day] = key.split("-").map(Number);
    if (unit === "month") return `${year}/${month}`;
    return `${month}/${day}${unit === "week" ? "〜" : ""}`;
};

/** 全サーバー合計のプレイ時間の棒グラフ */
export function PlaytimeChart({
    entries,
    to,
}: {
    readonly entries: readonly DailyPlaytime[];
    /** 集計の最後の日 (yyyy-MM-dd) */
    readonly to: string;
}) {
    const [unit, setUnit] = useState<PlaytimeUnit>("day");
    const bars = groupPlaytime(entries, to, unit);
    const total = bars.reduce((sum, bar) => sum + bar.minutes, 0);
    const max = Math.max(1, ...bars.map((bar) => bar.minutes));
    const step = Math.ceil(bars.length / 6);

    return (
        <Panel>
            <PillFilter
                label="集計の単位"
                options={UNITS}
                value={unit}
                onChange={setUnit}
            />
            <Note>
                合計 {formatMinutes(total)}、最大{" "}
                {formatMinutes(total ? max : 0)}
            </Note>
            <ol className={chartStyle}>
                {bars.map((bar, index) => (
                    <li key={bar.key} className={columnStyle}>
                        <span
                            className={tipStyle}
                            data-tip={index < bars.length / 2 ? "start" : "end"}
                        >
                            {dateLabel(bar.key, unit)}{" "}
                            {formatMinutes(bar.minutes)}
                        </span>
                        <div
                            className={barStyle}
                            style={{ height: `${(bar.minutes / max) * 100}%` }}
                        />
                        {(bars.length - 1 - index) % step === 0 ? (
                            <span className={tickStyle} aria-hidden="true">
                                {dateLabel(bar.key, unit)}
                            </span>
                        ) : null}
                    </li>
                ))}
            </ol>
        </Panel>
    );
}
