import { Badge, Field } from "@morinoparty/chlorophyll-react";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { css } from "styled-system/css";
import { z } from "zod";
import { ConfirmButton } from "@/components/confirm-button";
import { Page, Section } from "@/components/page";
import { LoadedView, Note, Panel } from "@/components/panel";
import { PlayerLink } from "@/components/player-link";
import { ApiError, callApi } from "@/lib/api";
import { formatDateTime, formatPoint } from "@/lib/format";
import { settle } from "@/lib/loaded";
import { segment } from "@/lib/segment";
import { isServerName, SERVER_LABELS } from "@/lib/servers";
import { staffMiddleware } from "@/lib/staff";
import { fetchAllPages, type Ticket } from "./-api/tickets";
import { TicketStatus } from "./-components/ticket-status";

interface Comment {
    readonly id: number;
    readonly authorType: string;
    readonly authorName: string;
    readonly authorUuid?: string | null;
    readonly content: string;
    readonly createdAt: string;
}

// moripautils の TicketService.MAX_CONTENT_LENGTH と同じ
const MAX_LENGTH = 1000;

const idSchema = z.number().int().positive();

const getTicket = createServerFn()
    .middleware([staffMiddleware])
    .validator(idSchema)
    .handler(async ({ data: id }) => {
        const path = `/plugins/moripautils/tickets/${segment(id)}`;
        const [ticket, comments] = await Promise.all([
            callApi<Ticket>("main", path, "チケットの取得").catch((error) => {
                throw error instanceof ApiError && error.status === 404
                    ? notFound()
                    : error;
            }),
            settle(
                fetchAllPages<Comment>(
                    `${path}/comments`,
                    "comments",
                    "返信の取得",
                ),
            ),
        ]);
        return { ticket, comments };
    });

const replyToTicket = createServerFn({ method: "POST" })
    .middleware([staffMiddleware])
    .validator(
        z.object({
            id: idSchema,
            content: z.string().trim().min(1).max(MAX_LENGTH),
        }),
    )
    .handler(({ data: { id, content }, context }) =>
        callApi<Comment>(
            "main",
            `/plugins/moripautils/tickets/${segment(id)}/comments`,
            "返信の送信",
            { method: "POST", body: { content }, by: context.viewer },
        ),
    );

export const Route = createFileRoute("/_signed_in/tickets/$id")({
    loader: ({ params }) => {
        const id = idSchema.safeParse(Number(params.id));
        if (!id.success) throw notFound();
        return getTicket({ data: id.data });
    },
    component: TicketPage,
});

const layoutStyle = css({
    display: "grid",
    gridTemplateColumns: { base: "minmax(0, 1fr)", lg: "minmax(0, 1fr) 320px" },
    alignItems: "start",
    gap: { base: "10", lg: "12" },
});

// 狭い画面では本文の前、広い画面では右の列に置く
const sideStyle = css({
    gridColumn: { lg: "2" },
    gridRow: { lg: "1" },
});

const threadStyle = css({
    display: "flex",
    flexDirection: "column",
    gap: { base: "10", md: "14" },
    minWidth: "0",
});

const factsStyle = css({
    display: "grid",
    gridTemplateColumns: {
        base: "repeat(2, minmax(0, 1fr))",
        lg: "minmax(0, 1fr)",
    },
    gap: "5",
    "& dt": { textStyle: "sm", fontWeight: "bold", color: "leaf.700" },
    "& dd": { mt: "1", overflowWrap: "anywhere" },
});

const contentStyle = css({
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere",
    lineHeight: "1.8",
});

const stackStyle = css({
    display: "flex",
    flexDirection: "column",
    gap: "4",
});

const staffCommentStyle = css({ bg: "white" });

const authorStyle = css({
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: "3",
    fontWeight: "bold",
    "& time": {
        ml: "auto",
        textStyle: "sm",
        fontWeight: "normal",
        color: "fg.muted",
    },
});

const textareaStyle = css({ bg: "white", borderRadius: "20px" });

function TicketPage() {
    const { ticket, comments } = Route.useLoaderData();
    return (
        <Page
            label="TICKET"
            title={`チケット #${ticket.id}`}
            back={{ to: "/tickets", label: "チケット一覧" }}
        >
            <div className={layoutStyle}>
                <TicketFacts ticket={ticket} />
                <div className={threadStyle}>
                    <Section title="内容">
                        <Panel>
                            <p className={contentStyle}>{ticket.content}</p>
                        </Panel>
                    </Section>
                    <Section title="やり取り">
                        <LoadedView result={comments}>
                            {(list) =>
                                list.length > 0 ? (
                                    <ol className={stackStyle}>
                                        {list.map((comment) => (
                                            <CommentItem
                                                key={comment.id}
                                                comment={comment}
                                            />
                                        ))}
                                    </ol>
                                ) : (
                                    <Note>まだ返信はありません</Note>
                                )
                            }
                        </LoadedView>
                    </Section>
                    <Section title="返信">
                        <ReplyForm key={ticket.id} ticket={ticket} />
                    </Section>
                </div>
            </div>
        </Page>
    );
}

function TicketFacts({ ticket }: { readonly ticket: Ticket }) {
    return (
        <Panel className={sideStyle}>
            <dl className={factsStyle}>
                <div>
                    <dt>状態</dt>
                    <dd>
                        <TicketStatus ticket={ticket} />
                    </dd>
                </div>
                <div>
                    <dt>プレイヤー</dt>
                    <dd>
                        <PlayerLink
                            uuid={ticket.playerUuid}
                            name={ticket.playerName}
                        />
                    </dd>
                </div>
                <div>
                    <dt>カテゴリー</dt>
                    <dd>{ticket.categoryName ?? ticket.categoryId}</dd>
                </div>
                <div>
                    <dt>サーバー</dt>
                    <dd>
                        {isServerName(ticket.server)
                            ? SERVER_LABELS[ticket.server]
                            : ticket.server}
                    </dd>
                </div>
                <div>
                    <dt>場所</dt>
                    <dd>
                        {ticket.location.world} ({formatPoint(ticket.location)})
                    </dd>
                </div>
                <div>
                    <dt>受付日時</dt>
                    <dd>{formatDateTime(ticket.createdAt)}</dd>
                </div>
            </dl>
        </Panel>
    );
}

function CommentItem({ comment }: { readonly comment: Comment }) {
    const staff = comment.authorType === "STAFF";
    return (
        <li>
            <Panel className={staff ? staffCommentStyle : undefined}>
                <div className={authorStyle}>
                    {comment.authorUuid ? (
                        <PlayerLink
                            uuid={comment.authorUuid}
                            name={comment.authorName}
                        />
                    ) : (
                        comment.authorName
                    )}
                    {staff ? <Badge variant="subtle">運営</Badge> : null}
                    <time dateTime={comment.createdAt}>
                        {formatDateTime(comment.createdAt)}
                    </time>
                </div>
                <p className={contentStyle}>{comment.content}</p>
            </Panel>
        </li>
    );
}

function ReplyForm({ ticket }: { readonly ticket: Ticket }) {
    const [content, setContent] = useState("");
    return (
        <div className={stackStyle}>
            <Field.Root>
                <Field.Label>本文</Field.Label>
                <Field.Textarea
                    rows={5}
                    maxLength={MAX_LENGTH}
                    className={textareaStyle}
                    value={content}
                    onChange={(event) => setContent(event.target.value)}
                />
                <Field.HelperText>
                    サービスアカウントの名前で投稿されます。(
                    {content.length} / {MAX_LENGTH})
                </Field.HelperText>
            </Field.Root>
            <div>
                <ConfirmButton
                    label="返信する"
                    title={`チケット #${ticket.id} に返信しますか？`}
                    description={`${ticket.playerName} さんに届きます。送った返信は取り消せません。`}
                    success="返信しました"
                    size="md"
                    disabled={content.trim() === ""}
                    action={async () => {
                        await replyToTicket({
                            data: { id: ticket.id, content },
                        });
                        setContent("");
                    }}
                />
            </div>
        </div>
    );
}
