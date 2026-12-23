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
    gap: { base: "10", md: "14" },
    px: { base: "5", md: "10", xl: "72px" },
    pt: { base: "10", md: "16" },
    pb: "24",
});

const labelStyle = css({
    fontWeight: "bold",
    letterSpacing: "-0.05em",
    lineHeight: "1.1",
    color: "leaf.700",
});

const titleRowStyle = css({
    display: "flex",
    flexWrap: "wrap",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: "6",
    mt: { base: "5", md: "8" },
});

const titleStyle = css({
    fontSize: { base: "4xl", md: "6xl" },
    fontWeight: "bold",
    lineHeight: "1.15",
    color: "leaf.600",
});

const descriptionStyle = css({
    mt: "5",
    maxWidth: "3xl",
    lineHeight: "1.66",
    color: "leaf.700",
});

const actionsStyle = css({
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: "2",
});

const ruleStyle = css({
    mt: { base: "8", md: "12" },
    height: "3px",
    borderRadius: "full",
    bg: "leaf.100",
});

const backStyle = css({
    display: "inline-block",
    mb: "6",
    textStyle: "sm",
    fontWeight: "bold",
    color: "leaf.700",
    _hover: { textDecoration: "underline", textUnderlineOffset: "4px" },
});

export interface PageProps {
    /** 見出しの上に置く英字のラベル (例: `PLUGINS`) */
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

/** 全ページ共通の枠。英字ラベル、大きな見出し、太い罫線の下に中身を並べる */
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
            <header className="reveal">
                {back ? (
                    <Link
                        to={back.to}
                        params={back.params}
                        className={backStyle}
                    >
                        ← {back.label}
                    </Link>
                ) : null}
                <p className={labelStyle}>{label}</p>
                <div className={titleRowStyle}>
                    <h1 className={titleStyle}>{title}</h1>
                    {actions ? (
                        <div className={actionsStyle}>{actions}</div>
                    ) : null}
                </div>
                {description ? (
                    <div className={descriptionStyle}>{description}</div>
                ) : null}
                <div className={ruleStyle} />
            </header>
            {children}
        </div>
    );
}

const sectionStyle = css({
    display: "flex",
    flexDirection: "column",
    gap: "5",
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
    fontSize: { base: "2xl", md: "3xl" },
    fontWeight: "bold",
    lineHeight: "1.2",
    color: "leaf.600",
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

const pillsStyle = css({ display: "flex", flexWrap: "wrap", gap: "2" });

const pillStyle = css({
    minWidth: "24",
    px: "5",
    py: "2",
    borderRadius: "full",
    bg: "leaf.100",
    color: "leaf.700",
    textAlign: "center",
    textStyle: "sm",
    fontWeight: "bold",
    transition: "background-color 0.3s",
    _hover: { bg: "white" },
    _focusVisible: {
        outlineStyle: "solid",
        outlineWidth: "2px",
        outlineColor: "colorPalette.focus.ring",
        outlineOffset: "2px",
    },
    "&[aria-current=page], &[aria-pressed=true]": {
        bg: "leaf.700",
        color: "leaf.50",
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
