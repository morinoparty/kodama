import { Button } from "@morinoparty/chlorophyll-react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import {
    Page,
    PageError,
    PillFilter,
    PillNav,
    Section,
} from "@/components/page";

const meta = {
    title: "Components/Page",
    component: Page,
    parameters: { layout: "fullscreen", path: "/plugins" },
    args: { label: "PLUGINS", title: "プラグイン" },
} satisfies Meta<typeof Page>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
    args: {
        description: "サーバーに入っているプラグインです。",
        actions: <Button size="md">追加</Button>,
        children: (
            <>
                <PillNav
                    label="ページ"
                    items={[
                        { label: "プラグイン", to: "/plugins" },
                        { label: "ショップ", to: "/shops" },
                    ]}
                />
                <Section
                    title="更新できるもの"
                    actions={
                        <Button size="sm" intent="secondary">
                            すべて更新
                        </Button>
                    }
                >
                    <p>ここに中身が入ります。</p>
                </Section>
            </>
        ),
    },
};

export const WithBackLink: Story = {
    args: { back: { to: "/plugins", label: "プラグイン" }, title: "LuckPerms" },
};

export const Filter: Story = {
    render: function Render() {
        const [value, setValue] = useState("all");
        return (
            <PillFilter
                label="種類"
                options={[
                    { value: "all", label: "すべて" },
                    { value: "SELL", label: "販売" },
                    { value: "BUY", label: "買取" },
                ]}
                value={value}
                onChange={setValue}
            />
        );
    },
};

export const LoadFailed: Story = {
    render: () => (
        <PageError
            error={new Error("プラグイン一覧の取得に失敗しました (500)")}
            reset={() => {}}
        />
    ),
};
