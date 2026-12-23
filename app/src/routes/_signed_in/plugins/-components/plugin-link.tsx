import { Link } from "@tanstack/react-router";
import { css } from "styled-system/css";
import type { ServerName } from "@/lib/servers";

const linkStyle = css({
    fontWeight: "bold",
    color: "leaf.600",
    _hover: { textDecoration: "underline", textUnderlineOffset: "4px" },
});

export function PluginLink({
    server,
    name,
}: {
    readonly server: ServerName;
    readonly name: string;
}) {
    return (
        <Link
            to="/plugins/$server/plugin/$name"
            params={{ server, name }}
            className={linkStyle}
        >
            {name}
        </Link>
    );
}

const linksStyle = css({
    display: "flex",
    flexWrap: "wrap",
    columnGap: "5",
    rowGap: "2",
});

export function PluginLinks({
    server,
    names,
}: {
    readonly server: ServerName;
    readonly names: readonly string[];
}) {
    return (
        <div className={linksStyle}>
            {names.map((name) => (
                <PluginLink key={name} server={server} name={name} />
            ))}
        </div>
    );
}
