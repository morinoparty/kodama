import { z } from "zod";

/** mc-api が 1 回に受け付ける件数 */
export const MAX_BATCH = 100;

/** ハイフンの有無と大文字小文字を問わず受け取り、小文字・ハイフンありに揃える */
export const uuidSchema = z
    .string()
    .trim()
    .regex(
        /^(?:[0-9a-f]{32}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i,
        "UUID の形式ではありません",
    )
    .transform((value) =>
        value
            .replaceAll("-", "")
            .toLowerCase()
            .replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5"),
    );

export const registerSchema = z.object({
    uuids: z
        .array(uuidSchema)
        .min(1, "UUID を 1 件以上入力してください")
        .max(MAX_BATCH, `一度に登録できるのは ${MAX_BATCH} 件までです`),
    /** 新規の先頭 10 件は、その場でプロフィールを取得する */
    fetch: z.boolean(),
});

/** 改行・カンマ・空白で区切られた入力を、送れる UUID と読めない値に分ける */
export const parseUuids = (text: string) => {
    const uuids: string[] = [];
    const invalid: string[] = [];
    for (const token of text.split(/[\s,]+/).filter(Boolean)) {
        const result = uuidSchema.safeParse(token);
        if (result.success) uuids.push(result.data);
        else invalid.push(token);
    }
    return { uuids, invalid };
};
