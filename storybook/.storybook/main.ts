import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
    stories: ["../stories/**/*.stories.tsx"],
    // 書体はアプリと同じファイルを使う
    staticDirs: [{ from: "../../app/public/fonts", to: "/fonts" }],
    addons: ["@storybook/addon-a11y", "@storybook/addon-docs"],
    framework: {
        name: "@storybook/react-vite",
        options: {
            builder: {
                viteConfigPath: "vite.config.ts",
            },
        },
    },
};

export default config;
