import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const tuiOnly = env.CIPHERPHALL_TUI_ONLY === "1";
  const ignoreTuiWatch = env.CIPHERPHALL_IGNORE_TUI_WATCH === "1";
  const disableHmr = env.CIPHERPHALL_DISABLE_HMR === "1";

  const ignored = [
    "**/cipherphall-engine/**",
    "**/target/**",
    "**/src-tauri/target/**",
    // Prevent HMR reloads when generated assets are written by Tauri.
    "**/assets/standees/**",
    "**/assets/exported/**",
  ];

  if (tuiOnly) {
    ignored.push("**/src-tauri/**", "**/plans/**", "**/.beads/**", "**/assets/generated/**");
  }
  if (ignoreTuiWatch) {
    ignored.push("**/src/app/deck/cyberdecks/**");
  }

  return {
    plugins: [react()],
    // Serve assets folder as static files
    publicDir: "assets",
    server: {
      fs: {
        // Allow serving files from the assets directory
        allow: [".", "assets"],
      },
      hmr: disableHmr ? false : undefined,
      watch: {
        ignored,
      },
    },
  };
});
