import { PillNav } from "@/components/page";

export function PlayersNav() {
    return (
        <PillNav
            label="プレイヤーのメニュー"
            items={[
                { label: "オンライン", to: "/players" },
                { label: "mc-api 登録", to: "/players/register" },
            ]}
        />
    );
}
