import type { Meta, StoryObj } from "@storybook/react-vite";
import { AppShell } from "@/components/app-shell";
import { Page } from "@/components/page";

const meta = {
    title: "Components/AppShell",
    component: AppShell,
    parameters: { layout: "fullscreen", path: "/plugins" },
    args: {
        viewer: {
            uuid: "069a79f4-44e9-4726-a5be-fca90e38aaf5",
            name: "Notch",
            isStaff: true,
        },
        children: <Page label="PLUGINS" title="プラグイン" />,
    },
} satisfies Meta<typeof AppShell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
