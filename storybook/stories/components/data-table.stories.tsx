import type { Meta, StoryObj } from "@storybook/react-vite";
import { DataTable, type DataTableProps } from "@/components/data-table";

interface Plugin {
    readonly name: string;
    readonly version: string;
    readonly size: number;
}

// DataTable はジェネリックなので、行の型をここで決める
const meta: Meta<DataTableProps<Plugin>> = {
    title: "Components/DataTable",
    component: DataTable,
    args: {
        rows: [
            { name: "LuckPerms", version: "5.4.150", size: 1400 },
            { name: "Vault", version: "1.7.3", size: 280 },
            { name: "QuickShop-Hikari", version: "6.2.0.9", size: 9100 },
        ],
        columns: [
            { header: "名前", value: (row) => row.name },
            { header: "バージョン", cell: (row) => row.version },
            {
                header: "サイズ",
                value: (row) => row.size,
                cell: (row) => `${row.size} KB`,
            },
        ],
        rowKey: (row) => row.name,
    },
};

export default meta;

type Story = StoryObj<DataTableProps<Plugin>>;

export const Default: Story = {};

export const Empty: Story = {
    args: { rows: [], emptyMessage: "プラグインがありません" },
};

export const WithoutSearch: Story = { args: { searchable: false } };
