import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { Page } from "@/components/page";
import { Tile, tileGridStyle } from "@/components/tile";
import { settle } from "@/lib/loaded";
import { SERVER_LABELS, SERVERS } from "@/lib/servers";
import { staffMiddleware } from "@/lib/staff";
import { fetchLists } from "./-api/lists";

const getCounts = createServerFn()
    .middleware([staffMiddleware])
    .handler(() =>
        Promise.all(
            SERVERS.map(async (server) => ({
                server,
                counts: await settle(
                    fetchLists(server).then(({ installed, managed }) => ({
                        installed: installed.length,
                        managed: managed.length,
                    })),
                ),
            })),
        ),
    );

export const Route = createFileRoute("/_signed_in/plugins/")({
    loader: () => getCounts(),
    component: PluginsPage,
});

function PluginsPage() {
    const servers = Route.useLoaderData();
    return (
        <Page label="PLUGINS" title="プラグイン">
            <div className={tileGridStyle}>
                {servers.map(({ server, counts }, index) => (
                    <Tile
                        key={server}
                        title={SERVER_LABELS[server]}
                        to="/plugins/$server"
                        params={{ server }}
                        index={index}
                    >
                        {counts.ok
                            ? `導入済み ${counts.data.installed}、MPM の管理下 ${counts.data.managed}`
                            : counts.error}
                    </Tile>
                ))}
            </div>
        </Page>
    );
}
