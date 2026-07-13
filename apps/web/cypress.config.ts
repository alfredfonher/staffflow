import { defineConfig } from "cypress";
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { loadWebEnv } = require("./scripts/load-env");

loadWebEnv(__dirname);

export default defineConfig({
  e2e: {
    baseUrl: process.env.NEXT_PUBLIC_APP_URL || `http://localhost:${process.env.WEB_PORT || 5000}`,
    setupNodeEvents(on, config) {
      // implement node event listeners here
    },
  },
  viewportWidth: 1280,
  viewportHeight: 720,
  video: false,
  screenshotOnRunFailure: true,
});
