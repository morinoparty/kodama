import type { Group, Railway, Station } from "../-api/fetch";
import {
    changedKeys,
    groupSchema,
    railwaySchema,
    stationSchema,
} from "../-api/schema";
import { saveGroup, saveRailway, saveStation } from "../-api/write";
import {
    ColorField,
    FormDialog,
    type Option,
    PointField,
    parseForm,
    readNumber,
    readPoint,
    readText,
    SelectField,
    SlugField,
    StationField,
    TextField,
} from "./fields";
import { groupOptions, NO_GROUP } from "./group-operator";
import { LINE_TYPES } from "./parts";

const NOTICE = "保存すると、メインサーバーにすぐ反映されます。";

export function GroupForm({ group }: { readonly group?: Group }) {
    return (
        <FormDialog
            trigger={group ? "編集" : "グループを作る"}
            title={group ? "グループを編集" : "グループを作る"}
            description={NOTICE}
            success={group ? "グループを変更しました" : "グループを作りました"}
            onSubmit={(form) => {
                const values = parseForm(groupSchema, {
                    slug: readText(form, "slug"),
                    name: readText(form, "name"),
                    color: readText(form, "color"),
                    numberingPrefix: readText(form, "numberingPrefix"),
                    numberingStart: readNumber(form, "numberingStart"),
                });
                const before = group && {
                    ...group,
                    numberingPrefix: group.numberingPrefix ?? null,
                };
                return saveGroup({
                    data: {
                        id: group?.id ?? null,
                        changed: changedKeys(before, values),
                        values,
                    },
                });
            }}
        >
            <TextField
                label="名前"
                name="name"
                defaultValue={group?.name}
                required
            />
            <SlugField defaultValue={group?.slug} />
            <ColorField defaultValue={group?.color} required={!!group} />
            <TextField
                label="駅番号の接頭辞"
                name="numberingPrefix"
                defaultValue={group?.numberingPrefix ?? ""}
                help="空なら駅番号を付けません"
            />
            <TextField
                label="駅番号の開始"
                name="numberingStart"
                type="number"
                step={1}
                defaultValue={group?.numberingStart ?? 1}
                required
            />
        </FormDialog>
    );
}

export function StationForm({ station }: { readonly station?: Station }) {
    return (
        <FormDialog
            trigger={station ? "編集" : "駅を作る"}
            title={station ? "駅を編集" : "駅を作る"}
            description={NOTICE}
            success={station ? "駅を変更しました" : "駅を作りました"}
            onSubmit={(form) => {
                const values = parseForm(stationSchema, {
                    slug: readText(form, "slug"),
                    name: readText(form, "name"),
                    color: readText(form, "color"),
                    world: readText(form, "world"),
                    point: readPoint(form, "point"),
                    overrideSize: readNumber(form, "overrideSize"),
                });
                const before = station && {
                    ...station,
                    overrideSize: station.overrideSize ?? null,
                };
                return saveStation({
                    data: {
                        id: station?.id ?? null,
                        changed: changedKeys(before, values),
                        values,
                    },
                });
            }}
        >
            <TextField
                label="名前"
                name="name"
                defaultValue={station?.name}
                required
            />
            <SlugField defaultValue={station?.slug} />
            <ColorField defaultValue={station?.color} required={!!station} />
            <TextField
                label="ワールド"
                name="world"
                defaultValue={station?.world ?? "world"}
                required
            />
            <PointField
                label="座標"
                name="point"
                defaultValue={station?.point}
            />
            <TextField
                label="地図での表示サイズ"
                name="overrideSize"
                type="number"
                step="any"
                min={0}
                defaultValue={station?.overrideSize ?? ""}
                help="空なら自動"
            />
        </FormDialog>
    );
}

const LINE_TYPE_OPTIONS: readonly Option[] = Object.entries(LINE_TYPES).map(
    ([value, label]) => ({ value, label }),
);

export function RailwayForm({
    railway,
    stations,
    groups,
}: {
    readonly railway?: Railway;
    readonly stations: readonly Station[];
    readonly groups: readonly Group[];
}) {
    const auto = railway ? undefined : "空なら座標にいちばん近い駅";
    return (
        <FormDialog
            trigger={railway ? "編集" : "路線を作る"}
            title={railway ? "路線を編集" : "路線を作る"}
            description={
                railway
                    ? `${NOTICE}始点、終点、方角のどれかを変えると、レールをたどって経路を引き直します。`
                    : `${NOTICE}始点から方角のとおりにレールをたどって経路を作ります。`
            }
            success={railway ? "路線を変更しました" : "路線を作りました"}
            onSubmit={(form) => {
                const group = readText(form, "group");
                const values = parseForm(railwaySchema, {
                    slug: readText(form, "slug"),
                    group: group === NO_GROUP ? null : group,
                    lineType: readText(form, "lineType"),
                    fromStation: readText(form, "fromStation"),
                    toStation: readText(form, "toStation"),
                    timeRequired: readNumber(form, "timeRequired"),
                    world: readText(form, "world"),
                    startPoint: readPoint(form, "startPoint"),
                    endPoint: readPoint(form, "endPoint"),
                    flags: readText(form, "flags"),
                });
                const before = railway && {
                    ...railway,
                    group: railway.group ?? null,
                };
                return saveRailway({
                    data: {
                        id: railway?.id ?? null,
                        changed: changedKeys(before, values),
                        values,
                    },
                });
            }}
        >
            <SlugField defaultValue={railway?.slug} />
            <SelectField
                label="グループ"
                name="group"
                options={groupOptions(groups)}
                defaultValue={railway?.group ?? NO_GROUP}
            />
            <SelectField
                label="向き"
                name="lineType"
                options={LINE_TYPE_OPTIONS}
                defaultValue={railway?.lineType ?? "UP_DOWN_LINE"}
            />
            <StationField
                label="出発駅"
                name="fromStation"
                stations={stations}
                defaultValue={railway?.fromStation}
                help={auto}
                required={!!railway}
            />
            <StationField
                label="到着駅"
                name="toStation"
                stations={stations}
                defaultValue={railway?.toStation}
                help={auto}
                required={!!railway}
            />
            {railway ? (
                <TextField
                    label="所要時間 (秒)"
                    name="timeRequired"
                    type="number"
                    min={0}
                    step={1}
                    defaultValue={railway.timeRequired}
                    help="経路を引き直すときに変えなければ、長さから計算し直します"
                    required
                />
            ) : null}
            <TextField
                label="ワールド"
                name="world"
                defaultValue={railway?.world ?? "world"}
                readOnly={!!railway}
                help={railway ? "あとから変えられません" : undefined}
                required
            />
            <PointField
                label="始点"
                name="startPoint"
                defaultValue={railway?.startPoint}
            />
            <PointField
                label="終点"
                name="endPoint"
                defaultValue={railway?.endPoint}
            />
            <TextField
                label="方角"
                name="flags"
                defaultValue={railway?.flags}
                pattern="[NSEW]+"
                title="N、S、E、W"
                help="出発する方角と、分岐ごとに進む方角を N、S、E、W で並べます (例: EE)"
                required
            />
        </FormDialog>
    );
}
