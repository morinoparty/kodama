import {
    Badge,
    Button,
    IconButton,
    Table,
} from "@morinoparty/chlorophyll-react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { ArrowDownIcon, ArrowUpIcon, XIcon } from "lucide-react";
import { type MouseEvent, useState } from "react";
import { flushSync } from "react-dom";
import { css } from "styled-system/css";
import { z } from "zod";
import { ConfirmButton } from "@/components/confirm-button";
import { Page, Section } from "@/components/page";
import { LoadedView } from "@/components/panel";
import { settle } from "@/lib/loaded";
import { staffMiddleware } from "@/lib/staff";
import {
    fetchGroup,
    fetchGroupStations,
    fetchRailwaysOf,
    fetchStations,
    type Group,
    type Station,
} from "../-api/fetch";
import { moveItem } from "../-api/schema";
import { removeItem, replaceGroupStations } from "../-api/write";
import { readText, StationField } from "../-components/fields";
import { GroupForm } from "../-components/forms";
import { Color, Facts, linkStyle, RailwayTable } from "../-components/parts";

const getGroup = createServerFn()
    .middleware([staffMiddleware])
    .validator(z.string())
    .handler(async ({ data: id }) => {
        const [group, order, railways, stations] = await Promise.all([
            fetchGroup(id),
            settle(fetchGroupStations(id)),
            settle(fetchRailwaysOf("groups", id)),
            settle(fetchStations()),
        ]);
        return {
            group,
            order,
            railways,
            stations: stations.ok ? stations.data : [],
        };
    });

export const Route = createFileRoute("/_signed_in/railway/group/$id")({
    loader: ({ params }) => getGroup({ data: params.id }),
    component: GroupPage,
});

function GroupPage() {
    const { group, order, railways, stations } = Route.useLoaderData();
    const navigate = Route.useNavigate();

    return (
        <Page
            label="GROUP"
            title={group.name}
            back={{ to: "/railway/group", label: "グループ一覧" }}
            actions={
                <>
                    <GroupForm group={group} />
                    <ConfirmButton
                        label="削除"
                        title={`${group.name} を削除しますか`}
                        description="メインサーバーからグループを消します。元に戻せません。路線が残っているグループは削除できません。"
                        success="グループを削除しました"
                        size="md"
                        danger
                        action={async () => {
                            await removeItem({
                                data: { resource: "groups", id: group.id },
                            });
                            await navigate({ to: "/railway/group" });
                        }}
                    />
                </>
            }
        >
            <Facts
                items={[
                    ["slug", group.slug],
                    ["色", <Color key="color" value={group.color} />],
                    ["駅番号の接頭辞", group.numberingPrefix || "なし"],
                    ["開始番号", group.numberingStart],
                ]}
            />
            <LoadedView result={order}>
                {(saved) => (
                    <StationOrder
                        // 保存された並びが変わったら、手元の編集を捨てて作り直す
                        key={saved.map((station) => station.id).join()}
                        group={group}
                        saved={saved}
                        stations={stations}
                    />
                )}
            </LoadedView>
            <Section title="路線">
                <LoadedView result={railways}>
                    {(rows) => (
                        <RailwayTable
                            railways={rows}
                            stations={stations}
                            groups={[group]}
                        />
                    )}
                </LoadedView>
            </Section>
        </Page>
    );
}

const addStyle = css({
    display: "flex",
    alignItems: "end",
    gap: "3",
    "& > div": { flex: "1", maxWidth: "md", minWidth: "0" },
});

const buttonsStyle = css({ display: "flex", gap: "1" });

function StationOrder({
    group,
    saved,
    stations,
}: {
    readonly group: Group;
    readonly saved: readonly Station[];
    readonly stations: readonly Station[];
}) {
    const [order, setOrder] = useState(saved);
    const before = saved.map((station) => station.id);
    const after = order.map((station) => station.id);
    const dirty = before.join() !== after.join();
    const rest = stations.filter((station) => !after.includes(station.id));

    const move = (
        event: MouseEvent<HTMLButtonElement>,
        from: number,
        to: number,
    ) => {
        const button = event.currentTarget;
        flushSync(() => setOrder(moveItem(order, from, to)));
        // 行の要素が動くとフォーカスが外れる。続けて押せるように戻す
        button.focus();
    };

    return (
        <Section
            title="駅の並び"
            actions={
                <>
                    {dirty ? (
                        <Button
                            intent="secondary"
                            size="sm"
                            onClick={() => setOrder(saved)}
                        >
                            元に戻す
                        </Button>
                    ) : null}
                    <ConfirmButton
                        label="並びを保存"
                        title="駅の並びを保存しますか"
                        description={`${group.name} の駅をこの順番に置き換えます。駅番号も付け直され、メインサーバーにすぐ反映されます。`}
                        success="駅の並びを保存しました"
                        disabled={!dirty}
                        action={() =>
                            replaceGroupStations({
                                data: { id: group.id, before, after },
                            })
                        }
                    />
                </>
            }
        >
            <form
                className={addStyle}
                onSubmit={(event) => {
                    event.preventDefault();
                    const id = readText(
                        new FormData(event.currentTarget),
                        "station",
                    );
                    const station = rest.find((item) => item.id === id);
                    if (station) setOrder([...order, station]);
                }}
            >
                <StationField
                    // 追加したら入力欄を空に戻す
                    key={order.length}
                    label="末尾に足す駅"
                    name="station"
                    stations={rest}
                    required
                />
                <Button type="submit" intent="secondary" size="md">
                    足す
                </Button>
            </form>
            <Table>
                <Table.Header>
                    <Table.Row>
                        <Table.Head>駅番号</Table.Head>
                        <Table.Head>駅</Table.Head>
                        <Table.Head>操作</Table.Head>
                    </Table.Row>
                </Table.Header>
                <Table.Body>
                    {order.length === 0 ? (
                        <Table.Empty colSpan={3}>駅がありません</Table.Empty>
                    ) : null}
                    {order.map((station, index) => (
                        <Table.Row key={station.id}>
                            <Table.Cell>
                                {group.numberingPrefix ? (
                                    <Badge variant="subtle">
                                        {group.numberingPrefix}
                                        {String(
                                            group.numberingStart + index,
                                        ).padStart(2, "0")}
                                    </Badge>
                                ) : (
                                    "なし"
                                )}
                            </Table.Cell>
                            <Table.Cell>
                                <Link
                                    to="/railway/station/$id"
                                    params={{ id: station.id }}
                                    className={linkStyle}
                                >
                                    {station.name}
                                </Link>
                            </Table.Cell>
                            <Table.Cell>
                                <div className={buttonsStyle}>
                                    <IconButton
                                        size="sm"
                                        aria-label={`${station.name} を上へ`}
                                        aria-disabled={index === 0}
                                        onClick={(event) =>
                                            move(event, index, index - 1)
                                        }
                                    >
                                        <ArrowUpIcon />
                                    </IconButton>
                                    <IconButton
                                        size="sm"
                                        aria-label={`${station.name} を下へ`}
                                        aria-disabled={
                                            index === order.length - 1
                                        }
                                        onClick={(event) =>
                                            move(event, index, index + 1)
                                        }
                                    >
                                        <ArrowDownIcon />
                                    </IconButton>
                                    <IconButton
                                        size="sm"
                                        aria-label={`${station.name} を外す`}
                                        onClick={() =>
                                            setOrder(
                                                order.filter(
                                                    (item) => item !== station,
                                                ),
                                            )
                                        }
                                    >
                                        <XIcon />
                                    </IconButton>
                                </div>
                            </Table.Cell>
                        </Table.Row>
                    ))}
                </Table.Body>
            </Table>
        </Section>
    );
}
