import { createToaster, Toaster } from "@morinoparty/chlorophyll-react";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";

const toaster = createToaster();

/** toast を積む場所。__root.tsx に 1 つだけ置く */
export function AppToaster() {
    return <Toaster toaster={toaster} />;
}

const messageOf = (error: unknown) =>
    error instanceof Error ? error.message : "原因不明のエラーです";

/**
 * 書き込み系のサーバー関数を呼ぶ。結果を toast で知らせ、成功したら loader を読み直す。
 * `run` は成功したかどうかを返すので、ダイアログを閉じるかどうかの判断に使える
 */
export function useAction() {
    const router = useRouter();
    const [pending, setPending] = useState(false);

    const run = async (
        action: () => Promise<unknown>,
        success: string,
    ): Promise<boolean> => {
        setPending(true);
        try {
            await action();
            toaster.create({ type: "success", title: success });
            await router.invalidate();
            return true;
        } catch (error) {
            toaster.create({
                type: "error",
                title: "操作に失敗しました",
                description: messageOf(error),
                closable: true,
            });
            return false;
        } finally {
            setPending(false);
        }
    };

    return { pending, run };
}
