import type { Meta, StoryObj } from "@storybook/react-vite";
import { ConfirmButton } from "@/components/confirm-button";
import { AppToaster } from "@/components/toaster";

const meta = {
    title: "Components/ConfirmButton",
    component: ConfirmButton,
    decorators: [
        (Story) => (
            <>
                <Story />
                <AppToaster />
            </>
        ),
    ],
    args: {
        label: "更新",
        title: "LuckPerms を更新しますか？",
        description: "次の再起動で新しいバージョンに切り替わります。",
        success: "更新しました",
        action: async () => {},
    },
} satisfies Meta<typeof ConfirmButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Danger: Story = {
    args: {
        label: "削除",
        title: "LuckPerms を削除しますか？",
        description: "元に戻せません。",
        success: "削除しました",
        danger: true,
    },
};

export const Failure: Story = {
    args: {
        action: async () => {
            throw new Error("更新に失敗しました (500)");
        },
    },
};
