import { defineConfig } from "tsup";
import { copy } from "fs-extra";

export default defineConfig({
  entry: ["./src/index.ts"],
  format: ["cjs"],
  outDir: "dist",
  onSuccess: async () => {
    await copy("./templates", "./dist/templates", { overwrite: true });
  },
})