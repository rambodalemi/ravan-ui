import type { Config } from "tailwindcss";
import ravanPreset from "@ravan-ui/tokens/preset";

export default {
  presets: [ravanPreset],
  darkMode: ["class"],
  content: [
    "./src/**/*.{ts,tsx}",
    "../../packages/registry/components/**/*.{ts,tsx}",
  ],
} satisfies Config;
