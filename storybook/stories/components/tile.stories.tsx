import type { Meta, StoryObj } from "@storybook/react-vite";
import { Tile, tileGridStyle } from "@/components/tile";

const meta = {
    title: "Components/Tile",
    component: Tile,
    args: { title: "プラグイン", to: "/plugins" },
} satisfies Meta<typeof Tile>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
    args: { children: "更新、固定、診断、追加" },
};

export const Grid: Story = {
    render: () => (
        <div className={tileGridStyle}>
            <Tile title="プラグイン" to="/plugins">
                更新、固定、診断、追加
            </Tile>
            <Tile title="チケット" to="/tickets" index={1}>
                問い合わせの確認と返信
            </Tile>
            <Tile title="ショップ" to="/shops" index={2} />
        </div>
    ),
};
