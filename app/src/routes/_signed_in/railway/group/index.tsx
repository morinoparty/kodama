import { createFileRoute, Link } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { DataTable } from "@/components/data-table";
import { Page } from "@/components/page";
import { staffMiddleware } from "@/lib/staff";
import { fetchGroups } from "../-api/fetch";
import { GroupForm } from "../-components/forms";
import { Color, linkStyle, RailwayNav } from "../-components/parts";

const getGroups = createServerFn()
    .middleware([staffMiddleware])
    .handler(() => fetchGroups());

export const Route = createFileRoute("/_signed_in/railway/group/")({
    loader: () => getGroups(),
    component: GroupsPage,
});

function GroupsPage() {
    return (
        <Page label="GROUPS" title="鉄道グループ" actions={<GroupForm />}>
            <RailwayNav />
            <DataTable
                rows={Route.useLoaderData()}
                rowKey={(row) => row.id}
                emptyMessage="グループがありません"
                columns={[
                    {
                        header: "名前",
                        value: (row) => row.name,
                        cell: (row) => (
                            <Link
                                to="/railway/group/$id"
                                params={{ id: row.id }}
                                className={linkStyle}
                            >
                                {row.name}
                            </Link>
                        ),
                    },
                    { header: "slug", value: (row) => row.slug },
                    {
                        header: "色",
                        cell: (row) => <Color value={row.color} />,
                    },
                    {
                        header: "駅番号の接頭辞",
                        value: (row) => row.numberingPrefix || "なし",
                    },
                    { header: "開始番号", value: (row) => row.numberingStart },
                ]}
            />
        </Page>
    );
}
