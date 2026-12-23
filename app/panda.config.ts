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
        createPreset({ brandColor: "mori", grayColor: stone, radius: "lg" }),
    ],

    // Chlorophyll のコンポーネントを Web 2027 の色と書体に揃える。形と余白は管理画面向けの標準のまま使う。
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
                    // 地と文字は無彩色にして、緑は操作できるものと選択中のものに使う
                    mori: {
                        bg: { DEFAULT: { value: p3("#fafbfa").value } },
                        fg: {
                            DEFAULT: { value: "{colors.gray.12}" },
                            muted: { value: "{colors.gray.11}" },
                            subtle: { value: "{colors.gray.11}" },
                        },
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
                                // 影の代わりに罫線で、白い面の上のボタンだと分かるようにする
                                borderWidth: "1px",
                                borderColor: "border",
                                "&:not(:disabled):not([data-disabled]):hover": {
                                    bg: "leaf.50",
                                },
                                _disabled: { opacity: "0.5" },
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
