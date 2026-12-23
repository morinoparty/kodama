import type { Meta, StoryObj } from "@storybook/react-vite";
import { PlayerLink } from "@/components/player-link";

const meta = {
    title: "Components/PlayerLink",
    component: PlayerLink,
    args: { uuid: "069a79f4-44e9-4726-a5be-fca90e38aaf5" },
} satisfies Meta<typeof PlayerLink>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { name: "Notch" } };

export const UnknownName: Story = {};
