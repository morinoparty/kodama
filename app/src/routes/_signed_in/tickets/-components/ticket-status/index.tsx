import { Badge } from "@morinoparty/chlorophyll-react";
import type { Ticket } from "../../-api/tickets";

// ゲーム内の表示にそろえる
const CLOSE_REASONS: Readonly<Record<string, string>> = {
    done: "対応完了",
    "not-planned": "対応しない",
    duplicate: "重複",
};

export const ticketStatusLabel = ({
    status,
    closeReason,
}: Pick<Ticket, "status" | "closeReason">) => {
    if (status === "OPEN") return "未対応";
    return closeReason
        ? (CLOSE_REASONS[closeReason] ?? closeReason)
        : "クローズ";
};

export function TicketStatus({
    ticket,
}: {
    readonly ticket: Pick<Ticket, "status" | "closeReason">;
}) {
    return (
        <Badge variant={ticket.status === "OPEN" ? "solid" : "subtle"}>
            {ticketStatusLabel(ticket)}
        </Badge>
    );
}
