import { z } from "zod";

const slug = z
    .string("slug を入力してください")
    .regex(/^[A-Za-z0-9_-]+$/, "slug に使えるのは英数字と _ と - だけです");
const name = z.string("名前を入力してください").min(1);
const color = z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "色は #RRGGBB で入力してください")
    .nullable();
const coordinate = z.number("座標を数字で入力してください");
const point = z.object({ x: coordinate, y: coordinate, z: coordinate });
const world = z.string("ワールドを入力してください").min(1);

// どの項目も null は「未設定」。作成では省き、更新では unset に回す
export const groupSchema = z.object({
    slug,
    name,
    color,
    numberingPrefix: z.string().nullable(),
    numberingStart: z.int("開始番号は整数で入力してください"),
});

export const stationSchema = z.object({
    slug,
    name,
    color,
    world,
    point,
    overrideSize: z
        .number()
        .positive("表示サイズは 0 より大きくしてください")
        .nullable(),
});

export const railwaySchema = z.object({
    slug,
    group: z.uuid().nullable(),
    lineType: z.enum(["UP_DOWN_LINE", "UP_LINE", "DOWN_LINE"]),
    fromStation: z.uuid().nullable(),
    toStation: z.uuid().nullable(),
    timeRequired: z.int().nonnegative().nullable(),
    world,
    startPoint: point,
    endPoint: point,
    flags: z
        .string("方角を入力してください")
        .regex(/^[NSEW]+$/, "方角に使えるのは N、S、E、W だけです"),
});

type Values = Readonly<Record<string, unknown>>;

/** 編集前と値が変わった項目の名前。新規作成 (before なし) では使わないので空 */
export const changedKeys = (before: Values | undefined, after: Values) =>
    before
        ? Object.keys(after).filter(
              (key) =>
                  JSON.stringify(after[key]) !== JSON.stringify(before[key]),
          )
        : [];

export const toCreateBody = (values: Values) =>
    Object.fromEntries(
        Object.entries(values).filter(([, value]) => value !== null),
    );

const UNSETTABLE = ["numberingPrefix", "overrideSize", "group"];
const TRACE = ["startPoint", "endPoint", "flags"];

/** 変わった項目だけの PATCH ボディ。unset はスキーマ上必須なので空でも送る */
export function toPatchBody(values: Values, changed: readonly string[]) {
    // 経路は 3 つ揃ったときだけ引き直され、欠けていると黙って無視される
    const keys = changed.some((key) => TRACE.includes(key))
        ? [...changed, ...TRACE]
        : changed;
    const entries = Object.entries(values).filter(([key]) =>
        keys.includes(key),
    );
    if (entries.length === 0) throw new Error("変更がありません");

    const unset = entries
        .filter(([, value]) => value === null)
        .map(([key]) => key);
    const locked = unset.find((key) => !UNSETTABLE.includes(key));
    if (locked) throw new Error(`${locked} は空にできません`);

    return { ...toCreateBody(Object.fromEntries(entries)), unset };
}

/** 1 つを別の位置へ動かした配列。動かす先が範囲外なら元のまま */
export const moveItem = <T>(items: readonly T[], from: number, to: number) => {
    const moved = [...items];
    if (to >= 0 && to < items.length) {
        moved.splice(to, 0, ...moved.splice(from, 1));
    }
    return moved;
};
