import { Portal, Tooltip } from "@morinoparty/chlorophyll-react";
import { css } from "styled-system/css";
import { ExternalLink } from "@/components/external-link";
import type { Repository } from "../-functions/origins";

const pathsStyle = css({ whiteSpace: "pre-line" });

/** リポジトリへのリンク。ほかのリポジトリからたどったものは、かざすと経路を出す */
export function OriginLink({ origin }: { readonly origin: Repository }) {
    const link = <ExternalLink href={origin.url}>{origin.label}</ExternalLink>;
    if (origin.paths.every((path) => path.length < 2)) return link;

    return (
        <Tooltip.Root openDelay={200} lazyMount unmountOnExit>
            <Tooltip.Trigger asChild>{link}</Tooltip.Trigger>
            <Portal>
                <Tooltip.Positioner>
                    <Tooltip.Content className={pathsStyle}>
                        {origin.paths
                            .map((path) => path.join(" → "))
                            .join("\n")}
                    </Tooltip.Content>
                </Tooltip.Positioner>
            </Portal>
        </Tooltip.Root>
    );
}
