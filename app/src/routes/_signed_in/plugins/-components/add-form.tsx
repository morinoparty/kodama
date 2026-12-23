import { Field } from "@morinoparty/chlorophyll-react";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { css } from "styled-system/css";
import { ConfirmButton } from "@/components/confirm-button";
import { Note, Panel } from "@/components/panel";
import { SERVER_LABELS, type ServerName } from "@/lib/servers";
import { runPluginAction } from "../-api/actions";

const rowStyle = css({
    display: "grid",
    gridTemplateColumns: { base: "1fr", md: "1fr 1fr auto" },
    alignItems: "end",
    gap: "4",
});

/** プラグインを MPM の管理下に置く。name を渡すと、そのプラグイン専用になる */
export function AddForm({
    server,
    name: fixedName,
}: {
    readonly server: ServerName;
    readonly name?: string;
}) {
    const navigate = useNavigate();
    const [typedName, setName] = useState("");
    const [typedVersion, setVersion] = useState("latest");
    const name = fixedName ?? typedName.trim();
    const version = typedVersion.trim();

    return (
        <Panel>
            <div className={rowStyle}>
                {fixedName ? null : (
                    <Field.Root>
                        <Field.Label>プラグイン名</Field.Label>
                        <Field.Input
                            value={typedName}
                            onChange={(event) => setName(event.target.value)}
                        />
                    </Field.Root>
                )}
                <Field.Root>
                    <Field.Label>バージョン</Field.Label>
                    <Field.Input
                        value={typedVersion}
                        onChange={(event) => setVersion(event.target.value)}
                    />
                </Field.Root>
                <ConfirmButton
                    label="追加"
                    size="md"
                    disabled={!name || !version}
                    title={`${name} を追加しますか？`}
                    description={`${SERVER_LABELS[server]}の MPM に ${name} (${version}) を登録します。jar はまだ入りません。続けてインストールしてください。`}
                    success={`${name} を追加しました`}
                    action={async () => {
                        await runPluginAction({
                            data: { server, name, action: "add", version },
                        });
                        await navigate({
                            to: "/plugins/$server/plugin/$name",
                            params: { server, name },
                        });
                    }}
                />
            </div>
            <Note>
                {
                    "バージョンは latest、1.2.3 のような固定、tag:beta、sync:プラグイン名 で指定できます。"
                }
            </Note>
        </Panel>
    );
}
