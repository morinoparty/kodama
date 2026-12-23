/** 画面の一部だけが失敗しうる取得の結果。失敗してもページ全体は落とさない */
export type Loaded<T> =
    | { readonly ok: true; readonly data: T }
    | { readonly ok: false; readonly error: string };

export const settle = async <T>(promise: Promise<T>): Promise<Loaded<T>> => {
    try {
        return { ok: true, data: await promise };
    } catch (error) {
        return {
            ok: false,
            error: error instanceof Error ? error.message : String(error),
        };
    }
};
