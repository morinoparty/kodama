import { Button, Spinner } from "@morinoparty/chlorophyll-react";
import {
    type ErrorComponentProps,
    Link,
    type LinkProps,
    useRouter,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import { css } from "styled-system/css";

const pageStyle = css({
    display: "flex",
    flexDirection: "column",
    gap: { base: "6", md: "8" },
    width: "full",
    maxWidth: "1440px",
    mx: "auto",
    px: { base: "4", md: "8" },
    pt: { base: "6", md: "8" },
    pb: "16",
});

const titleRowStyle = css({
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "4",
});

const titleStyle = css({
    fontSize: { base: "2xl", md: "3xl" },
    fontWeight: "bold",
    lineHeight: "1.3",
});

const descriptionStyle = css({
    mt: "2",
    maxWidth: "3xl",
    color: "fg.muted",
});

const actionsStyle = css({
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: "2",
});

const backStyle = css({
    display: "inline-block",
    mb: "2",
    textStyle: "sm",
    color: "leaf.700",
    _hover: { textDecoration: "underline", textUnderlineOffset: "4px" },
});

export interface PageProps {
    /** ブラウザのタブに出す区分 (例: `PLUGINS / MAIN`) */
    readonly label: string;
    readonly title: string;
    readonly description?: ReactNode;
    /** 見出しの右に置くボタン */
    readonly actions?: ReactNode;
    /** 詳細ページから一覧へ戻るリンク */
    readonly back?: Pick<LinkProps, "to" | "params"> & {
        readonly label: string;
    };
    readonly children?: ReactNode;
}

/** 全ページ共通の枠。見出しと操作の下に中身を並べる */
export function Page({
    label,
    title,
    description,
    actions,
    back,
    children,
}: PageProps) {
    return (
        <div className={pageStyle}>
            {/* label にはサーバー名も入るので、同じプラグインのタブを見分けられる */}
            <title>{`${title} - ${label} - Kodama`}</title>
            <header>
                {back ? (
                    <Link
                        to={back.to}
                        params={back.params}
                        className={backStyle}
                    >
                        ← {back.label}
                    </Link>
                ) : null}
                <div className={titleRowStyle}>
                    <h1 className={titleStyle}>{title}</h1>
                    {actions ? (
                        <div className={actionsStyle}>{actions}</div>
                    ) : null}
                </div>
                {description ? (
                    <div className={descriptionStyle}>{description}</div>
                ) : null}
            </header>
            {children}
        </div>
    );
}

const sectionStyle = css({
    display: "flex",
    flexDirection: "column",
    gap: "3",
    minWidth: "0",
});

const sectionHeadStyle = css({
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "3",
});

const sectionTitleStyle = css({
    fontSize: "lg",
    fontWeight: "bold",
    lineHeight: "1.4",
});

/** ページの中のひとまとまり */
export function Section({
    title,
    actions,
    children,
}: {
    readonly title: string;
    readonly actions?: ReactNode;
    readonly children: ReactNode;
}) {
    return (
        <section className={sectionStyle}>
            <div className={sectionHeadStyle}>
                <h2 className={sectionTitleStyle}>{title}</h2>
                {actions ? <div className={actionsStyle}>{actions}</div> : null}
            </div>
            {children}
        </section>
    );
}

const pillsStyle = css({ display: "flex", flexWrap: "wrap", gap: "1" });

const pillStyle = css({
    px: "3",
    py: "1.5",
    borderRadius: "full",
    color: "fg.muted",
    textStyle: "sm",
    fontWeight: "bold",
    _hover: { bg: "leaf.50" },
    _focusVisible: {
        outlineStyle: "solid",
        outlineWidth: "2px",
        outlineColor: "colorPalette.focus.ring",
        outlineOffset: "2px",
    },
    "&[aria-current=page], &[aria-pressed=true]": {
        bg: "leaf.100",
        color: "leaf.800",
    },
});

export interface PillLink extends Pick<LinkProps, "to" | "params"> {
    readonly label: string;
}

/** ピル型のページ内ナビ。サーバーの切り替えやタブに使う */
export function PillNav({
    label,
    items,
}: {
    /** 読み上げ用の名前 */
    readonly label: string;
    readonly items: readonly PillLink[];
}) {
    return (
        <nav aria-label={label} className={pillsStyle}>
            {items.map((item) => (
                <Link
                    key={item.label}
                    to={item.to}
                    params={item.params}
                    activeOptions={{ exact: true, includeSearch: false }}
                    className={pillStyle}
                >
                    {item.label}
                </Link>
            ))}
        </nav>
    );
}

/** ピル型の絞り込み。選択中のものは塗りつぶす */
export function PillFilter<T extends string>({
    label,
    options,
    value,
    onChange,
}: {
    readonly label: string;
    readonly options: readonly { readonly value: T; readonly label: string }[];
    readonly value: T;
    readonly onChange: (value: T) => void;
}) {
    return (
        // biome-ignore lint/a11y/useSemanticElements: fieldset は flex の折り返しと相性が悪い
        <div role="group" aria-label={label} className={pillsStyle}>
            {options.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    aria-pressed={option.value === value}
                    className={pillStyle}
                    onClick={() => onChange(option.value)}
                >
                    {option.label}
                </button>
            ))}
        </div>
    );
}

/** loader の失敗を受けるページ。router の defaultErrorComponent */
export function PageError({ error }: ErrorComponentProps) {
    const router = useRouter();
    return (
        <Page
            label="ERROR"
            title="読み込めませんでした"
            description={
                error instanceof Error ? error.message : "原因不明のエラーです"
            }
            actions={
                <Button size="md" onClick={() => router.invalidate()}>
                    もう一度読み込む
                </Button>
            }
        />
    );
}

export function PageNotFound() {
    return (
        <Page
            label="404"
            title="ページが見つかりません"
            back={{ to: "/", label: "ホームへ戻る" }}
        />
    );
}

const pendingStyle = css({
    display: "grid",
    placeItems: "center",
    minHeight: "60dvh",
    color: "leaf.600",
});

export function PagePending() {
    return (
        <div className={pendingStyle}>
            <Spinner size="lg" />
        </div>
    );
}
