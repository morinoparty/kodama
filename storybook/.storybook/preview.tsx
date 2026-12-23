import "@/style/app.css";
import type { Preview } from "@storybook/react-vite";
import { css } from "styled-system/css";
import { StoryRouter } from "./story-router";

// アプリの __root.tsx と同じ指定。Portal の描画先にも効くよう body に当てる
document.documentElement.classList.add("light");
document.body.classList.add(
    ...css({
        colorPalette: "mori",
        bg: "colorPalette.bg",
        color: "fg",
        overflowWrap: "anywhere",
    }).split(" "),
);

const preview: Preview = {
    parameters: {
        a11y: { test: "error" },
        layout: "padded",
        /** story を表示するときの URL。ナビの選択状態を見せるときに変える */
        path: "/",
    },
    decorators: [
        (Story, { parameters }) => (
            <StoryRouter path={parameters.path}>
                <Story />
            </StoryRouter>
        ),
    ],
    tags: ["autodocs"],
};

export default preview;
