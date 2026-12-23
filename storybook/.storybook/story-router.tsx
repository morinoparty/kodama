import {
    createMemoryHistory,
    createRootRoute,
    createRouter,
    RouterProvider,
} from "@tanstack/react-router";
import { createContext, type ReactNode, useContext, useState } from "react";

const StoryContext = createContext<ReactNode>(null);

const createStoryRouter = (path: string) =>
    createRouter({
        history: createMemoryHistory({ initialEntries: [path] }),
        routeTree: createRootRoute({
            component: () => useContext(StoryContext),
        }),
    });

/** Link を動かすためのルーター。どのパスでも story を描くので、リンク先の登録は要らない */
export function StoryRouter({
    path,
    children,
}: {
    readonly path: string;
    readonly children: ReactNode;
}) {
    const [router] = useState(() => createStoryRouter(path));
    return (
        <StoryContext value={children}>
            <RouterProvider router={router} />
        </StoryContext>
    );
}
