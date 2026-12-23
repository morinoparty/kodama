import { createRouter } from "@tanstack/react-router";
import { PageError, PageNotFound, PagePending } from "./components/page";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
    return createRouter({
        routeTree,
        scrollRestoration: true,
        defaultPreload: "intent",
        defaultPreloadStaleTime: 0,
        defaultErrorComponent: PageError,
        defaultNotFoundComponent: PageNotFound,
        defaultPendingComponent: PagePending,
        defaultPendingMs: 300,
    });
}

declare module "@tanstack/react-router" {
    interface Register {
        router: ReturnType<typeof getRouter>;
    }
}
