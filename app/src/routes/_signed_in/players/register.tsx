import { env } from "cloudflare:workers";
import { Badge, Button, Checkbox, Field } from "@morinoparty/chlorophyll-react";
import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { css } from "styled-system/css";
import { DataTable } from "@/components/data-table";
import { Page, Section } from "@/components/page";
import { Panel } from "@/components/panel";
import { useAction } from "@/components/toaster";
import { ApiError } from "@/lib/api";
import { staffMiddleware } from "@/lib/staff";
import { PlayersNav } from "./-components/players-nav";
import { MAX_BATCH, parseUuids, registerSchema } from "./-uuid";

const STATUS = {
    registered: { label: "登録", tone: "success" },
    updated: { label: "更新", tone: "success" },
    already_registered: { label: "登録済み", tone: "info" },
    pending: { label: "プロフィール取得待ち", tone: "warning" },
    not_found: { label: "Mojang に存在しない", tone: "error" },
} as const;

interface RegisterResult {
    readonly uuid: string;
    readonly status: keyof typeof STATUS;
    /** まとめて登録したときは返らない */
    readonly name?: string | null;
}

async function writeMcApi<T>(
    path: string,
    method: "PUT" | "POST",
    body: unknown,
): Promise<T> {
    const response = await fetch(`${env.MC_API_URL}/v1/players/${path}`, {
        method,
        headers: {
            Authorization: `Bearer ${env.MC_API_ASSIGN_TOKEN}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
    });
    if (!response.ok) {
        const detail = await response.text().catch(() => "");
        throw new ApiError(
            `mc-api への登録に失敗しました (${response.status}${detail ? `: ${detail}` : ""})`,
            response.status,
        );
    }
    return (await response.json()) as T;
}

const registerPlayers = createServerFn({ method: "POST" })
    .middleware([staffMiddleware])
    .validator(registerSchema)
    .handler(async ({ data, context }): Promise<readonly RegisterResult[]> => {
        const { uuids, fetch } = data;
        console.info(
            JSON.stringify({
                event: "staff-write",
                by: context.viewer.name,
                uuid: context.viewer.uuid,
                server: "mc-api",
                uuids,
            }),
        );
        if (uuids.length > 1) {
            const { results } = await writeMcApi<{
                results: RegisterResult[];
            }>("batch", "POST", { uuids, fetch });
            return results;
        }
        const [uuid] = uuids;
        try {
            // 名前は送らない。mc-api が信用して上書きするので、Mojang から取らせる。
            // 空でも本文が無いと 415 になる
            return [await writeMcApi<RegisterResult>(uuid, "PUT", {})];
        } catch (error) {
            if (error instanceof ApiError && error.status === 404) {
                return [{ uuid, status: "not_found" }];
            }
            throw error;
        }
    });

export const Route = createFileRoute("/_signed_in/players/register")({
    component: RegisterPage,
});

const textareaStyle = css({
    minHeight: "40",
    bg: "white",
    fontFamily: "mono",
    borderRadius: "20px",
});

const footerStyle = css({
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "4",
});

const uuidStyle = css({ fontFamily: "mono" });

function RegisterPage() {
    const [text, setText] = useState("");
    const [fetch, setFetch] = useState(false);
    const [error, setError] = useState<string>();
    const [rows, setRows] = useState<
        readonly (RegisterResult & { readonly index: number })[]
    >([]);
    const { pending, run } = useAction();
    const { uuids, invalid } = parseUuids(text);

    const submit = async () => {
        if (invalid.length > 0) {
            setError(
                `UUID の形式ではない値があります: ${invalid.slice(0, 5).join(", ")}${invalid.length > 5 ? " ほか" : ""}`,
            );
            return;
        }
        const input = registerSchema.safeParse({ uuids, fetch });
        if (!input.success) {
            setError(input.error.issues[0]?.message);
            return;
        }
        const done = await run(async () => {
            const results = await registerPlayers({ data: input.data });
            setRows((current) => [
                ...current,
                ...results.map((result, i) => ({
                    ...result,
                    index: current.length + i + 1,
                })),
            ]);
        }, "結果を表に追加しました");
        if (done) setText("");
    };

    return (
        <Page
            label="PLAYERS"
            title="mc-api 登録"
            description="登録したプレイヤーは、mc-api で名前や顔の画像を引けるようになります。"
            actions={<PlayersNav />}
        >
            <Panel>
                <form
                    noValidate
                    className={css({ display: "grid", gap: "5" })}
                    onSubmit={(event) => {
                        event.preventDefault();
                        void submit();
                    }}
                >
                    <Field invalid={error !== undefined} required>
                        <Field.Label>UUID</Field.Label>
                        <Field.Textarea
                            className={textareaStyle}
                            value={text}
                            autoComplete="off"
                            spellCheck={false}
                            onChange={(event) => {
                                setText(event.target.value);
                                setError(undefined);
                            }}
                        />
                        <Field.HelperText>
                            改行・カンマ・空白区切りで {MAX_BATCH} 件まで。1
                            件だけなら、その場でプロフィールも取得します。
                        </Field.HelperText>
                        <Field.ErrorText>{error}</Field.ErrorText>
                    </Field>
                    <div className={footerStyle}>
                        <Checkbox
                            checked={fetch}
                            onCheckedChange={(details) =>
                                setFetch(details.checked === true)
                            }
                        >
                            <Checkbox.Control />
                            <Checkbox.Label>
                                新規の先頭 10 件はその場でプロフィールを取得する
                            </Checkbox.Label>
                            <Checkbox.HiddenInput />
                        </Checkbox>
                        <Button type="submit" size="md" disabled={pending}>
                            {pending
                                ? "登録中…"
                                : `${uuids.length + invalid.length} 件を登録`}
                        </Button>
                    </div>
                </form>
            </Panel>
            {rows.length > 0 ? (
                <Section title="結果">
                    <DataTable
                        rows={rows}
                        rowKey={(row) => row.index}
                        columns={[
                            { header: "#", value: (row) => row.index },
                            {
                                header: "状態",
                                value: (row) => STATUS[row.status].label,
                                cell: (row) => (
                                    <Badge
                                        variant="subtle"
                                        status={STATUS[row.status].tone}
                                    >
                                        {STATUS[row.status].label}
                                    </Badge>
                                ),
                            },
                            {
                                header: "UUID",
                                value: (row) => row.uuid,
                                cell: (row) => (
                                    <span className={uuidStyle}>
                                        {row.uuid}
                                    </span>
                                ),
                            },
                            { header: "名前", value: (row) => row.name },
                        ]}
                    />
                </Section>
            ) : null}
        </Page>
    );
}
