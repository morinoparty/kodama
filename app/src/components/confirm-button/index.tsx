import {
    Button,
    type ButtonProps,
    Dialog,
    Portal,
} from "@morinoparty/chlorophyll-react";
import { type ReactNode, useState } from "react";
import { css } from "styled-system/css";
import { useAction } from "../toaster";

export interface ConfirmButtonProps {
    /** ボタンの文言。ダイアログの実行ボタンにも使う */
    readonly label: string;
    /** 同じ文言のボタンが並ぶ一覧で、対象が分かる読み上げ用の名前 */
    readonly ariaLabel?: string;
    readonly title: string;
    /** 何が起きるか。元に戻せない操作ならそう書く */
    readonly description: ReactNode;
    readonly action: () => Promise<unknown>;
    readonly success: string;
    readonly danger?: boolean;
    readonly disabled?: boolean;
    /** 確認の中で選んでもらう入力欄。開いている間だけ置かれる */
    readonly children?: ReactNode;
    /** 入力が足りず、まだ実行できない */
    readonly incomplete?: boolean;
    readonly size?: ButtonProps["size"];
}

/** 本番のサーバーを書き換える操作のボタン。必ず確認を挟んでから実行する */
export function ConfirmButton({
    label,
    ariaLabel,
    title,
    description,
    action,
    success,
    danger,
    disabled,
    children,
    incomplete,
    size = "sm",
}: ConfirmButtonProps) {
    const [open, setOpen] = useState(false);
    const { pending, run } = useAction();
    const palette = danger
        ? css({
              colorPalette: "red",
              // solid (red.9) は白文字とのコントラストが足りない
              bg: "red.11",
          })
        : undefined;

    return (
        <Dialog.Root
            open={open}
            onOpenChange={(details) => setOpen(details.open)}
            role="alertdialog"
        >
            <Dialog.Trigger asChild>
                <Button
                    intent="secondary"
                    size={size}
                    disabled={disabled}
                    aria-label={ariaLabel}
                >
                    {label}
                </Button>
            </Dialog.Trigger>
            <Portal>
                <Dialog.Backdrop />
                <Dialog.Positioner>
                    <Dialog.Content>
                        <Dialog.Header>
                            <Dialog.Title>{title}</Dialog.Title>
                            <Dialog.Description>
                                {description}
                            </Dialog.Description>
                        </Dialog.Header>
                        {open ? children : null}
                        <Dialog.Footer>
                            <Dialog.CloseTrigger asChild>
                                <Button
                                    intent="secondary"
                                    size="md"
                                    disabled={pending}
                                >
                                    やめる
                                </Button>
                            </Dialog.CloseTrigger>
                            <Button
                                size="md"
                                className={palette}
                                // disabled にするとフォーカスが外れ、失敗したあとキーボードでやり直せない
                                aria-disabled={pending}
                                disabled={incomplete}
                                onClick={async () => {
                                    if (pending) return;
                                    if (await run(action, success)) {
                                        setOpen(false);
                                    }
                                }}
                            >
                                {pending ? "実行中…" : label}
                            </Button>
                        </Dialog.Footer>
                    </Dialog.Content>
                </Dialog.Positioner>
            </Portal>
        </Dialog.Root>
    );
}
