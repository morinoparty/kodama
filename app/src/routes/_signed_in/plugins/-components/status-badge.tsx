import { Badge, type BadgeProps } from "@morinoparty/chlorophyll-react";
import type { Status } from "../-functions/merge";

const LOOKS: Partial<Record<Status, BadgeProps>> = {
    更新あり: { variant: "solid" },
    最新: { variant: "outline" },
    未導入: { status: "warning" },
    再起動待ち: { status: "warning" },
    記録と違う: { status: "error" },
    確認失敗: { status: "error" },
};

export function StatusBadge({ status }: { readonly status: Status }) {
    return (
        <Badge size="sm" variant="subtle" {...LOOKS[status]}>
            {status}
        </Badge>
    );
}
