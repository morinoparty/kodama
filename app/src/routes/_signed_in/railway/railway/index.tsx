import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { Page } from "@/components/page";
import { settle } from "@/lib/loaded";
import { staffMiddleware } from "@/lib/staff";
import { fetchGroups, fetchRailways, fetchStations } from "../-api/fetch";
import { RailwayForm } from "../-components/forms";
import { RailwayNav, RailwayTable } from "../-components/parts";

const getRailways = createServerFn()
    .middleware([staffMiddleware])
    .handler(async () => {
        const [railways, stations, groups] = await Promise.all([
            fetchRailways(),
            settle(fetchStations()),
            settle(fetchGroups()),
        ]);
        return {
            railways,
            stations: stations.ok ? stations.data : [],
            groups: groups.ok ? groups.data : [],
        };
    });

export const Route = createFileRoute("/_signed_in/railway/railway/")({
    loader: () => getRailways(),
    component: RailwaysPage,
});

function RailwaysPage() {
    const { railways, stations, groups } = Route.useLoaderData();
    return (
        <Page
            label="RAILWAYS"
            title="路線"
            actions={<RailwayForm stations={stations} groups={groups} />}
        >
            <RailwayNav />
            <RailwayTable
                railways={railways}
                stations={stations}
                groups={groups}
            />
        </Page>
    );
}
