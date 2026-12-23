import type { HTMLAttributes, ReactNode } from "react";
import { css, cx } from "styled-system/css";
import type { Loaded } from "@/lib/loaded";

const panelStyle = css({
    display: "flex",
    flexDirection: "column",
    gap: "4",
    p: { base: "4", md: "6" },
    borderWidth: "1px",
    borderColor: "border",
    borderRadius: "xl",
    bg: "white",
    minWidth: "0",
});

/** 罫線で囲んだ白い面。フォームやひとまとまりの情報を載せる */
export function Panel({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
    return <div {...props} className={cx(panelStyle, className)} />;
}

const noteStyle = css({ textStyle: "sm", color: "fg.muted" });

/** 空の一覧や補足に使う控えめな 1 行 */
export function Note({ children }: { readonly children: ReactNode }) {
    return <p className={noteStyle}>{children}</p>;
}

/** `settle()` の結果を描く。失敗したらその場所にだけ理由を出す */
export function LoadedView<T>({
    result,
    children,
}: {
    readonly result: Loaded<T>;
    readonly children: (data: T) => ReactNode;
}) {
    return result.ok ? children(result.data) : <Note>{result.error}</Note>;
}
