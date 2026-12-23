import { formatNumber } from "@/lib/format";

/** QuickShop の API が返すショップ */
export interface ApiShop {
    readonly shopId: number;
    /** SELL は店主が売る、BUY は店主が買い取る */
    readonly mode: "BUY" | "SELL";
    readonly price: number;
    /** 1 回の取引で動く個数 */
    readonly stackingAmount: number;
    /** 一覧では値が無いことが多い。無制限のショップは -1 になる */
    readonly remaining?: number | null;
    readonly unlimited: boolean;
    /** サーバーが出すショップには無い */
    readonly owner?: string | null;
    readonly location: {
        readonly world: string;
        readonly x: number;
        readonly y: number;
        readonly z: number;
    };
    readonly item: {
        readonly lore: readonly { readonly text: string }[];
        readonly meta: {
            readonly displayName: { readonly text: string };
            readonly enchantment: Readonly<Record<string, number>>;
        };
        readonly type: { readonly name: string };
    };
}

/** `<gold>名前</gold>` のような MiniMessage の装飾を外す */
const plain = (text: string) =>
    text.replace(/<[!/]?[a-z_#][^<>]*>/gi, "").trim();

/** 画面に出す項目だけを抜き出す */
export const toShop = ({ item, ...shop }: ApiShop) => ({
    id: shop.shopId,
    mode: shop.mode,
    price: shop.price,
    amount: shop.stackingAmount,
    remaining: shop.unlimited ? ("unlimited" as const) : shop.remaining,
    owner: shop.owner,
    world: shop.location.world,
    x: shop.location.x,
    y: shop.location.y,
    z: shop.location.z,
    material: item.type.name.toLowerCase().replaceAll("_", " "),
    name: plain(item.meta.displayName.text),
    enchantments: Object.entries(item.meta.enchantment)
        .map(([name, level]) => `${name.replaceAll("_", " ")} ${level}`)
        .join(", "),
});

export type Shop = ReturnType<typeof toShop>;

export const toLore = (shop: ApiShop) =>
    shop.item.lore.map((line) => plain(line.text)).join("\n");

export const MODE_LABELS = { SELL: "販売", BUY: "買取" } as const;

export const isSoldOut = (shop: Shop) =>
    shop.mode === "SELL" && shop.remaining === 0;

export const formatRemaining = (shop: Shop) => {
    if (shop.remaining === "unlimited") return "無制限";
    if (isSoldOut(shop)) return "在庫切れ";
    return typeof shop.remaining === "number"
        ? formatNumber(shop.remaining)
        : "不明";
};
