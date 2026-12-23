import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { createMiddleware } from "@tanstack/react-start";
import { AppShell } from "@/components/app-shell";
import { Page } from "@/components/page";
import { getAuth } from "@/lib/auth";
import { getViewer } from "@/lib/staff";

// 未ログインのページ表示をサインインへ送る。
// サーバー関数はここを通らないので、それぞれが staffMiddleware で守る
const requireSession = createMiddleware({ type: "request" }).server(
    async ({ next, request }) => {
        const auth = await getAuth();
        if (!(await auth.api.getSession({ headers: request.headers }))) {
            throw redirect({ to: "/auth/sign-in" });
        }
        return next();
    },
);

export const Route = createFileRoute("/_signed_in")({
    server: { middleware: [requireSession] },
    loader: async () => {
        const viewer = await getViewer();
        if (!viewer) throw redirect({ to: "/auth/sign-in" });
        return { viewer };
    },
    // ロールの確認は子の画面の取得と並んで走る。画面を移るたびには取り直さない
    staleTime: 5 * 60_000,
    component: SignedInLayout,
});

function SignedInLayout() {
    const { viewer } = Route.useLoaderData();
    return (
        <AppShell viewer={viewer}>
            {viewer.isStaff ? (
                <Outlet />
            ) : (
                <Page
                    label="STAFF ONLY"
                    title="運営メンバー専用です"
                    description="Kodama を使うには MineAuth の staff ロールが必要です。"
                />
            )}
        </AppShell>
    );
}
