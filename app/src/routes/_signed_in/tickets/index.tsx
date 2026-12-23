import { createFileRoute, Link } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { css } from "styled-system/css";
import { type Column, DataTable } from "@/components/data-table";
import { Page, PillFilter } from "@/components/page";
import { PlayerLink } from "@/components/player-link";
import { formatDateTime } from "@/lib/format";
import { isServerName, SERVER_LABELS } from "@/lib/servers";
import { staffMiddleware } from "@/lib/staff";
import { fetchAllPages, type Ticket } from "./-api/tickets";
import { TicketStatus, ticketStatusLabel } from "./-components/ticket-status";

const getTickets = createServerFn()
    .middleware([staffMiddleware])
    .handler(async () =>
        (
            await fetchAllPages<Ticket>(
                "/plugins/moripautils/tickets",
                "tickets",
                "チケット一覧の取得",
            )
        ).reverse(),
    );

export const Route = createFileRoute("/_signed_in/tickets/")({
    loader: () => getTickets(),
    component: TicketsPage,
});

const contentStyle = css({
    display: "block",
    maxWidth: { base: "240px", md: "360px" },
    overflow: "hidden",
    textOverflow: "ellipsis",
    fontWeight: "bold",
    _hover: { textDecoration: "underline", textUnderlineOffset: "4px" },
});

const COLUMNS: readonly Column<Ticket>[] = [
    { header: "番号", value: (ticket) => ticket.id },
    {
        header: "内容",
        value: (ticket) => ticket.content,
        cell: (ticket) => (
            <Link
                to="/tickets/$id"
                params={{ id: String(ticket.id) }}
                className={contentStyle}
            >
                {ticket.content}
            </Link>
        ),
    },
    {
        header: "カテゴリー",
        value: (ticket) => ticket.categoryName ?? ticket.categoryId,
    },
    {
        header: "プレイヤー",
        value: (ticket) => ticket.playerName,
        cell: (ticket) => (
            <PlayerLink uuid={ticket.playerUuid} name={ticket.playerName} />
        ),
    },
    {
        header: "サーバー",
        value: ({ server }) =>
            isServerName(server) ? SERVER_LABELS[server] : server,
    },
    {
        header: "状態",
        value: ticketStatusLabel,
        cell: (ticket) => <TicketStatus ticket={ticket} />,
    },
    {
        header: "受付日時",
        value: (ticket) => ticket.createdAt,
        cell: (ticket) => formatDateTime(ticket.createdAt),
    },
];

const STATUSES = [
    { value: "OPEN", label: "未対応" },
    { value: "CLOSED", label: "クローズ" },
] as const;

function TicketsPage() {
    const tickets = Route.useLoaderData();
    const [status, setStatus] =
        useState<(typeof STATUSES)[number]["value"]>("OPEN");
    return (
        <Page label="TICKETS" title="チケット">
            <DataTable
                rows={tickets.filter((ticket) => ticket.status === status)}
                columns={COLUMNS}
                rowKey={(ticket) => ticket.id}
                emptyMessage="チケットはありません"
                filters={
                    <PillFilter
                        label="状態で絞り込む"
                        options={STATUSES}
                        value={status}
                        onChange={setStatus}
                    />
                }
            />
        </Page>
    );
}
