import {
    createListCollection,
    Portal,
    Select,
} from "@morinoparty/chlorophyll-react";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { css } from "styled-system/css";
import { ConfirmButton } from "@/components/confirm-button";
import { Note } from "@/components/panel";
import { SERVER_LABELS, type ServerName } from "@/lib/servers";
import {
    connectPlugin,
    getVersions,
    runPluginAction,
    type Version,
} from "../-api/actions";
import type { PluginRow } from "../-functions/merge";
import {
    type Choice,
    defaultChoice,
    syncTargetOf,
    versionChoices,
} from "../-functions/versions";
import { useSlow } from "./use-slow";

const RESTART = "反映されるのは、サーバーの再起動後です。";

/** バージョンを選んで入れ替えるボタン。管理外のプラグインでは、選んだバージョンで MPM につなぐ */
export function VersionButton({
    server,
    row,
    size,
}: {
    readonly server: ServerName;
    readonly row: PluginRow;
    readonly size?: "sm" | "md";
}) {
    const router = useRouter();
    const [choice, setChoice] = useState<Choice>();
    const { status, target, available } = row;
    const name = available?.name ?? row.name;
    const where = `${SERVER_LABELS[server]}の ${row.name}`;
    // 連動する更新は一部だけ失敗することがあるので、失敗しても読み直す
    const reload = () => router.invalidate();
    const update = () =>
        runPluginAction({ data: { server, name, action: "update" } }).finally(
            reload,
        );

    const syncTarget = syncTargetOf(row);
    if (syncTarget) {
        return (
            <ConfirmButton
                label="更新"
                ariaLabel={`${row.name} を更新`}
                size={size}
                disabled={status !== "更新あり"}
                title={`${row.name} を更新しますか？`}
                description={`${where} を、${syncTarget} に合わせて ${target} にします。${RESTART}`}
                success={`${row.name} を更新しました`}
                action={update}
            />
        );
    }

    const connecting = !row.managed;
    const label = connecting
        ? "つなぐ"
        : status === "更新あり"
          ? "更新"
          : "バージョンを変更";
    const version = choice?.value ?? "";

    return (
        <ConfirmButton
            label={label}
            ariaLabel={`${row.name}: ${label}`}
            size={size}
            disabled={row.isLocked || Boolean(row.strayJar)}
            title={
                connecting
                    ? `${row.name} を MPM につなぎますか？`
                    : `${row.name} のバージョンを選ぶ`
            }
            description={
                connecting
                    ? `${where} (${row.current}) を ${available?.origin?.label ?? "MPM のリポジトリ"} の jar に入れ替えて、MPM で管理します。いまの jar は消えます。${RESTART}`
                    : `${where} を入れ替えます。latest は「更新」のたびに最新になり、バージョンを選ぶとそこに固定します。このプラグインに同期しているものも一緒に変わります。${RESTART}`
            }
            success={
                connecting
                    ? `${row.name} を MPM につなぎました`
                    : `${row.name} を変更しました`
            }
            incomplete={!choice}
            action={() =>
                connecting
                    ? connectPlugin({
                          data: { server, name, version },
                      }).finally(reload)
                    : choice?.keepsRequirement
                      ? update()
                      : runPluginAction({
                            data: { server, name, action: "version", version },
                        }).finally(reload)
            }
        >
            <VersionSelect
                server={server}
                name={name}
                row={row}
                choice={choice}
                onChange={setChoice}
            />
        </ConfirmButton>
    );
}

function VersionSelect({
    server,
    name,
    row,
    choice,
    onChange,
}: {
    readonly server: ServerName;
    readonly name: string;
    readonly row: PluginRow;
    readonly choice: Choice | undefined;
    readonly onChange: (choice: Choice | undefined) => void;
}) {
    const versions = useSlow(async (): Promise<Version[]> => {
        const list = await getVersions({ data: { server, name } });
        const choices = versionChoices(row, list);
        const initial = defaultChoice(row, choices);
        onChange(choices.find(({ value }) => value === initial));
        return list;
    }, name);

    if (!versions) return <Note>バージョンを読み込んでいます…</Note>;
    if (!versions.ok) return <Note>{versions.error}</Note>;
    const collection = createListCollection({
        items: versionChoices(row, versions.data),
    });

    return (
        <div className={css({ display: "grid", gap: "3" })}>
            <Select.Root
                collection={collection}
                value={choice ? [choice.value] : []}
                onValueChange={({ items }) => onChange(items[0])}
            >
                <Select.Label>バージョン</Select.Label>
                <Select.Control>
                    <Select.Trigger>
                        <Select.ValueText placeholder="バージョンを選ぶ" />
                        <Select.Indicator />
                    </Select.Trigger>
                </Select.Control>
                <Portal>
                    <Select.Positioner>
                        <Select.Content>
                            {collection.items.map((item) => (
                                <Select.Item key={item.value} item={item}>
                                    <Select.ItemText>
                                        {item.label}
                                    </Select.ItemText>
                                    <Select.ItemIndicator />
                                </Select.Item>
                            ))}
                        </Select.Content>
                    </Select.Positioner>
                </Portal>
                <Select.HiddenSelect />
            </Select.Root>
            {row.managed && row.status !== "未確認" && !row.requirement ? (
                <Note>
                    このサーバーの MPM は指定を返さないので、latest
                    への切り替えはまだ選べません。MPM を更新すると選べます。
                </Note>
            ) : null}
        </div>
    );
}
