import { useEffect, useState } from "react";
import { type Loaded, settle } from "@/lib/loaded";

/**
 * 数秒かかる取得を、ページを出したあとに行う。取れるまでは undefined。
 * loader に置くと、リンクにホバーしただけの先読みでも本番サーバーに重い処理が走る。
 *
 * @param key 変わったら取り直す値。操作のあとも読み直すよう、loader の結果を渡す
 */
export function useSlow<T>(load: () => Promise<T>, key: unknown) {
    const [result, setResult] = useState<Loaded<T>>();
    // biome-ignore lint/correctness/useExhaustiveDependencies: load は毎回新しい関数になる
    useEffect(() => {
        let active = true;
        settle(load()).then((next) => {
            if (active) setResult(next);
        });
        return () => {
            active = false;
        };
    }, [key]);
    return result;
}
