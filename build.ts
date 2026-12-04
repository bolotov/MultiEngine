import * as esbuild from "https://deno.land/x/esbuild@v0.20.1/mod.js";
import { denoPlugins } from "https://deno.land/x/esbuild_deno_loader@0.9.0/mod.ts";
import * as path from "https://deno.land/std@0.224.0/path/mod.ts";

const __dirname = path.dirname(path.fromFileUrl(import.meta.url));

async function build() {
  console.log("Building bundle...");

  try {
    await esbuild.build({
      // Use the Deno loader plugin to resolve imports from deno.json and import maps
      plugins: [...denoPlugins({
        configPath: path.join(__dirname, "deno.json"),
      })],
      entryPoints: [path.join(__dirname, "main.ts")],
      outfile: path.join(__dirname, "main.dist.js"),
      bundle: true,
      format: "esm",
      target: "es2020",
      // Keep ndarray-wasm external so the browser's import map can find it
      external: ["ndarray-wasm/*"],
    });
    console.log("Build successful: main.dist.js");
  } catch (e) {
    console.error("Build failed:", e);
  } finally {
    // Esbuild in Deno requires explicit stop to exit the process
    esbuild.stop();
  }
}

if (import.meta.main) {
  build();
}
