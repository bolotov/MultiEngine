// Centralized dependency management for the Unified Engine

// Exporting NDArray and WASM loader from the engine's shared library
// @ts-ignore: Deno import map handles this
export { NDArray, loadVoxelModule } from "ndarray-wasm/ndarray.js";

// Re-usable WASM Management
export { WasmManager } from "./common/WasmManager.ts";
export type { WasmManifest } from "./common/WasmManager.ts";

// Shared Logger
export { L, LogLevel } from "./common/Logger.ts";

// Standard library utilities
export * as path from "std/path/mod.ts";
export * as assert from "std/assert/mod.ts";
