import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.mycompass.pilot",
  appName: "MyCompass",
  webDir: "dist",
  ios: { contentInset: "never" },
};

export default config;
