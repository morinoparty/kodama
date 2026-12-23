import type { Meta, StoryObj } from "@storybook/react-vite";
import { LoadedView, Note, Panel } from "@/components/panel";

const meta = {
    title: "Components/Panel",
    component: Panel,
} satisfies Meta<typeof Panel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
    args: { children: <p>フォームやひとまとまりの情報を載せる面です。</p> },
};

export const Empty: Story = {
    args: { children: <Note>いまは誰もいません</Note> },
};

export const LoadFailed: Story = {
    args: {
        children: (
            <LoadedView
                result={{
                    ok: false,
                    error: "所持金の取得に失敗しました (500)",
                }}
            >
                {() => null}
            </LoadedView>
        ),
    },
};
