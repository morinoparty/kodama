import {
    Button,
    createListCollection,
    Dialog,
    Field,
    Portal,
    Select,
} from "@morinoparty/chlorophyll-react";
import { type ComponentProps, type ReactNode, useId, useState } from "react";
import { css } from "styled-system/css";
import type { z } from "zod";
import { useAction } from "@/components/toaster";
import type { Point, Station } from "../-api/fetch";

const bodyStyle = css({ display: "flex", flexDirection: "column", gap: "5" });

/** 入力を送信で確定するダイアログ。onSubmit が投げたら開いたまま理由を出す */
export function FormDialog({
    trigger,
    title,
    description,
    success,
    onSubmit,
    children,
}: {
    readonly trigger: string;
    readonly title: string;
    readonly description: string;
    readonly success: string;
    readonly onSubmit: (form: FormData) => Promise<unknown>;
    readonly children: ReactNode;
}) {
    const [open, setOpen] = useState(false);
    const { pending, run } = useAction();

    return (
        <Dialog.Root
            size="lg"
            lazyMount
            unmountOnExit
            open={open}
            onOpenChange={(details) => setOpen(details.open)}
        >
            <Dialog.Trigger asChild>
                <Button size="md">{trigger}</Button>
            </Dialog.Trigger>
            <Portal>
                <Dialog.Backdrop />
                <Dialog.Positioner>
                    <Dialog.Content asChild>
                        <form
                            onSubmit={async (event) => {
                                event.preventDefault();
                                if (pending) return;
                                const form = new FormData(event.currentTarget);
                                if (
                                    await run(
                                        async () => onSubmit(form),
                                        success,
                                    )
                                )
                                    setOpen(false);
                            }}
                        >
                            <Dialog.Header>
                                <Dialog.Title>{title}</Dialog.Title>
                                <Dialog.Description>
                                    {description}
                                </Dialog.Description>
                            </Dialog.Header>
                            <Dialog.Body className={bodyStyle}>
                                {children}
                            </Dialog.Body>
                            <Dialog.Footer>
                                <Dialog.CloseTrigger asChild>
                                    <Button
                                        type="button"
                                        intent="secondary"
                                        size="md"
                                        disabled={pending}
                                    >
                                        やめる
                                    </Button>
                                </Dialog.CloseTrigger>
                                <Button
                                    type="submit"
                                    size="md"
                                    aria-disabled={pending}
                                >
                                    {pending ? "保存中…" : "保存"}
                                </Button>
                            </Dialog.Footer>
                        </form>
                    </Dialog.Content>
                </Dialog.Positioner>
            </Portal>
        </Dialog.Root>
    );
}

export const readText = (form: FormData, name: string) =>
    String(form.get(name) ?? "").trim() || null;

export const readNumber = (form: FormData, name: string) => {
    const text = readText(form, name);
    return text === null ? null : Number(text);
};

export const readPoint = (form: FormData, name: string) => ({
    x: readNumber(form, `${name}.x`),
    y: readNumber(form, `${name}.y`),
    z: readNumber(form, `${name}.z`),
});

/** 入力の誤りは、最初の 1 つを読める文にして投げる */
export function parseForm<T extends z.ZodType>(schema: T, input: unknown) {
    const result = schema.safeParse(input);
    if (!result.success) throw new Error(result.error.issues[0].message);
    return result.data;
}

type TextFieldProps = Omit<ComponentProps<typeof Field.Input>, "size"> & {
    readonly label: string;
    readonly help?: string;
};

export function TextField({ label, help, required, ...props }: TextFieldProps) {
    return (
        <Field.Root required={required}>
            <Field.Label>
                {label}
                <Field.RequiredIndicator />
            </Field.Label>
            <Field.Input autoComplete="off" {...props} />
            {help ? <Field.HelperText>{help}</Field.HelperText> : null}
        </Field.Root>
    );
}

export function SlugField({
    defaultValue,
}: {
    readonly defaultValue?: string;
}) {
    return (
        <TextField
            label="slug"
            name="slug"
            defaultValue={defaultValue}
            pattern="[A-Za-z0-9_\-]+"
            title="英数字と _ と -"
            help="英数字と _ と - だけ"
            required
        />
    );
}

const colorRowStyle = css({
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr) 64px",
    gap: "2",
    "& input[type=color]": { p: "1.5", cursor: "pointer" },
});

/** #RRGGBB の入力欄と色見本。どちらを変えても揃う */
export function ColorField({
    defaultValue = "",
    required,
}: {
    readonly defaultValue?: string;
    readonly required: boolean;
}) {
    const [color, setColor] = useState(defaultValue);
    return (
        <div className={colorRowStyle}>
            <TextField
                label="色"
                name="color"
                value={color}
                onChange={(event) => setColor(event.target.value)}
                pattern="#[0-9A-Fa-f]{6}"
                title="#RRGGBB"
                placeholder="例: #347E5E"
                help={required ? undefined : "空なら自動で決まります"}
                required={required}
            />
            <TextField
                label="見本"
                aria-label="色を選ぶ"
                type="color"
                value={/^#[0-9A-Fa-f]{6}$/.test(color) ? color : "#ffffff"}
                onChange={(event) => setColor(event.target.value.toUpperCase())}
            />
        </div>
    );
}

const pointStyle = css({
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: "2",
    "& legend": { mb: "1.5", textStyle: "sm", fontWeight: "bold" },
});

export function PointField({
    label,
    name,
    defaultValue,
}: {
    readonly label: string;
    readonly name: string;
    readonly defaultValue?: Point;
}) {
    return (
        <fieldset className={pointStyle}>
            <legend>{label}</legend>
            {(["x", "y", "z"] as const).map((axis) => (
                <TextField
                    key={axis}
                    label={axis.toUpperCase()}
                    name={`${name}.${axis}`}
                    type="number"
                    step="any"
                    defaultValue={defaultValue?.[axis]}
                    required
                />
            ))}
        </fieldset>
    );
}

export interface Option {
    readonly value: string;
    readonly label: string;
    readonly group?: string;
}

export function SelectField({
    label,
    name,
    options,
    defaultValue,
}: {
    readonly label: string;
    readonly name: string;
    readonly options: readonly Option[];
    readonly defaultValue: string;
}) {
    const collection = createListCollection({
        items: options,
        groupBy: (option) => option.group ?? "",
    });
    return (
        <Select.Root
            collection={collection}
            name={name}
            defaultValue={[defaultValue]}
        >
            <Select.Label>{label}</Select.Label>
            <Select.Control>
                <Select.Trigger>
                    <Select.ValueText />
                    <Select.Indicator />
                </Select.Trigger>
            </Select.Control>
            <Select.HiddenSelect />
            <Portal>
                <Select.Positioner>
                    <Select.Content>
                        {collection.group().map(([group, items]) => (
                            <Select.ItemGroup key={group}>
                                {group ? (
                                    <Select.ItemGroupLabel>
                                        {group}
                                    </Select.ItemGroupLabel>
                                ) : null}
                                {items.map((item) => (
                                    <Select.Item key={item.value} item={item}>
                                        <Select.ItemText>
                                            {item.label}
                                        </Select.ItemText>
                                        <Select.ItemIndicator />
                                    </Select.Item>
                                ))}
                            </Select.ItemGroup>
                        ))}
                    </Select.Content>
                </Select.Positioner>
            </Portal>
        </Select.Root>
    );
}

/**
 * 駅を名前で探して選ぶ欄。フォームには UUID を載せる。
 * 駅は 200 近くあり、開いて探す Select では日本語名を絞り込めないので datalist を使う
 */
export function StationField({
    label,
    name,
    stations,
    defaultValue,
    help,
    required,
}: {
    readonly label: string;
    readonly name: string;
    readonly stations: readonly Station[];
    readonly defaultValue?: string;
    readonly help?: string;
    readonly required?: boolean;
}) {
    const listId = useId();
    const textOf = (station: Station) => `${station.name} (${station.slug})`;
    const initial = stations.find((station) => station.id === defaultValue);
    const [text, setText] = useState(initial ? textOf(initial) : "");
    const idOf = (value: string) =>
        stations.find((station) => textOf(station) === value)?.id;

    return (
        <div>
            <TextField
                label={label}
                list={listId}
                value={text}
                placeholder="駅名か slug で探す"
                help={help}
                required={required}
                onChange={(event) => {
                    const { value } = event.target;
                    setText(value);
                    event.target.setCustomValidity(
                        value && !idOf(value)
                            ? "候補から駅を選んでください"
                            : "",
                    );
                }}
            />
            <input type="hidden" name={name} value={idOf(text) ?? ""} />
            <datalist id={listId}>
                {stations.map((station) => (
                    <option key={station.id} value={textOf(station)} />
                ))}
            </datalist>
        </div>
    );
}
