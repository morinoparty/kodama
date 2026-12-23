import { createPreset, stone } from "@morinoparty/chlorophyll-react/preset";
import { defineConfig } from "@pandacss/dev";

// morino.party (Web 2027) と同じ色。Figma が Display P3 なので、hex の数値をそのまま P3 として読む
const p3 = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) =>
        (Number.parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(4),
    );
    return { value: `color(display-p3 ${r} ${g} ${b})` };
};

const leaf = {
    50: p3("#eaf2ef"),
    100: p3("#cdebdf"),
    200: p3("#b5deca"),
    300: p3("#9ccfb4"),
    400: p3("#7dbd9d"),
    500: p3("#5ea181"),
    600: p3("#347e5e"),
    700: p3("#2d634b"),
    800: p3("#1f4634"),
    900: p3("#133323"),
};

const flatShadow = { value: "0 0 0 0 transparent" };

export default defineConfig({
    preflight: true,

    // Chlorophyll の preset がデザイントークン (色 / 角丸 / textStyle) と
    // 各コンポーネントの recipe をまとめて提供する
    presets: [
        // Panda 2 は preset-base (ユーティリティ・条件・パターン) を自動では足さない
        "@pandacss/preset-base",
        "@pandacss/preset-panda",
        createPreset({ brandColor: "mori", grayColor: stone, radius: "3xl" }),
    ],

    // Chlorophyll のコンポーネントを Web 2027 の見た目に寄せる。
    // コンポーネントは mori パレット経由で色を引くので、その 12 段階を leaf に差し替えれば全体が揃う
    theme: {
        extend: {
            tokens: {
                fonts: {
                    sans: {
                        value: "'GLF Fonem Mixed', 'GenJyuuGothicLP', 'Hiragino Sans', 'Noto Sans JP', system-ui, sans-serif",
                    },
                    en: {
                        value: "'GLF Fonem', 'GenJyuuGothicLP', system-ui, sans-serif",
                    },
                },
                colors: {
                    leaf,
                    sea: {
                        100: p3("#c9eaed"),
                        200: p3("#acdde1"),
                        600: p3("#077d84"),
                    },
                    mori: {
                        light: {
                            1: p3("#f6faf8"),
                            2: p3("#e0f1ea"),
                            3: p3("#d8eee5"),
                            4: leaf[100],
                            5: leaf[200],
                            6: leaf[200],
                            7: leaf[300],
                            8: leaf[400],
                            9: leaf[600],
                            10: leaf[700],
                            11: leaf[600],
                            12: leaf[800],
                        },
                    },
                },
            },
            semanticTokens: {
                colors: {
                    mori: {
                        bg: { DEFAULT: { value: "{colors.leaf.50}" } },
                        fg: {
                            DEFAULT: { value: "{colors.leaf.800}" },
                            muted: { value: "{colors.leaf.700}" },
                            subtle: { value: "{colors.leaf.700}" },
                        },
                    },
                    fg: {
                        DEFAULT: { value: "{colors.leaf.800}" },
                        muted: { value: "{colors.leaf.700}" },
                        subtle: { value: "{colors.leaf.700}" },
                        placeholder: { value: "{colors.leaf.600}" },
                    },
                    border: {
                        DEFAULT: { value: "{colors.leaf.200}" },
                        muted: { value: "{colors.leaf.200}" },
                        subtle: { value: "{colors.leaf.100}" },
                    },
                },
                // 影を使わず、面の色だけで重なりを見せる
                shadows: {
                    xs: flatShadow,
                    sm: flatShadow,
                    md: flatShadow,
                    lg: flatShadow,
                    xl: flatShadow,
                    inset: {
                        raised: {
                            DEFAULT: flatShadow,
                            hover: flatShadow,
                            subtle: { DEFAULT: flatShadow, hover: flatShadow },
                        },
                    },
                },
                radii: {
                    item: { value: "12px" },
                    control: { value: "{radii.full}" },
                    popover: { value: "20px" },
                    panel: { value: "28px" },
                },
            },
            slotRecipes: {
                // control をピル型にしたぶん、ラジオボタンに見えないよう四角へ戻す
                checkbox: { base: { control: { borderRadius: "6px" } } },
            },
            recipes: {
                button: {
                    base: { fontWeight: "bold", letterSpacing: "normal" },
                    variants: {
                        intent: {
                            primary: {
                                "&:not(:disabled):not([data-disabled]):hover": {
                                    boxShadow: "none",
                                },
                            },
                            secondary: {
                                // Panel (leaf.100) の上に置いても見えるよう一段濃くする
                                bg: "leaf.200",
                                color: "leaf.800",
                                "&:not(:disabled):not([data-disabled]):hover": {
                                    bg: "white",
                                },
                                _disabled: { bg: "leaf.200", opacity: "0.5" },
                            },
                        },
                    },
                },
            },
        },
    },

    include: ["./src/**/*.{ts,tsx}"],
    exclude: [],

    // @morinoparty/chlorophyll-react は node_modules 配下の生 TSX を
    // そのまま配布しており、variant は実行時に渡される。Panda の静的抽出が
    // 効かないため、preset の各 recipe が自分で `staticCss: ["*"]` を持っている。
    // こちら側で使うレシピを並べ直す必要はない

    jsxFramework: "react",
    outdir: "styled-system",
});
