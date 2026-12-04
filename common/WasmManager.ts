import { L } from "../deps.ts";

/**
 * WasmManager (Core Component)
 *
 * A high-performance, version-aware WASM loader with persistent caching.
 * Designed for re-use across Voxel Engines, Simulators, and Data Science tools.
 */

export interface WasmManifest {
  name: string;
  version: string;
  hash: string;
  wasmUrl: string;
  importObject?: WebAssembly.Imports;
}

export type ProgressCallback = (received: number, total: number) => void;

export class WasmManager {
  private cacheName: string;

  constructor(private name: string) {
    this.cacheName = `wasm-cache-${name}`;
  }

  /**
   * Loads a versioned WASM module.
   * Checks local Cache API first; fetches and persists if version mismatch or missing.
   * Gracefully falls back to standard fetch if Cache API is unavailable.
   */
  public async load(manifest: WasmManifest, onProgress?: ProgressCallback): Promise<WebAssembly.Instance> {
    const hasCacheAPI = typeof caches !== 'undefined';
    const cache = hasCacheAPI ? await caches.open(this.cacheName) : null;
    const versionedUrl = `${manifest.wasmUrl}?v=${manifest.hash}`;

    // 1. Try to find in cache if available
    let response = cache ? await cache.match(versionedUrl) : null;

    if (!response) {
      if (hasCacheAPI) {
        L.info(`[WasmManager:${this.name}] Cache miss or new version (${manifest.version}). Fetching...`);
      } else {
        L.warn(`[WasmManager:${this.name}] Cache API unavailable (Not localhost or non-HTTPS). Falling back to direct fetch.`);
      }

      // 2. Fetch fresh copy
      const freshResponse = await fetch(manifest.wasmUrl);
      if (!freshResponse.ok) throw new Error(`Failed to fetch WASM: ${freshResponse.statusText}`);

      // 3. Track progress and optionally cache
      response = await this.trackProgressAndCache(cache, versionedUrl, freshResponse, onProgress);
    } else {
      L.info(`[WasmManager:${this.name}] Loading version ${manifest.version} from persistent cache.`);
      if (onProgress) onProgress(1, 1);
    }

    // 4. Instantiate
    const { instance } = await WebAssembly.instantiateStreaming(response, manifest.importObject);
    return instance;
  }

  /**
   * Helper to handle the Progress API and atomic cache persistence.
   */
  private async trackProgressAndCache(
    cache: any, // Cache
    url: string,
    response: Response,
    onProgress?: ProgressCallback
  ): Promise<Response> {
    const total = parseInt(response.headers.get("content-length") || "0", 10);
    let received = 0;

    const reader = response.body?.getReader();
    if (!reader) return response;

    const stream = new ReadableStream({
      async start(controller) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          received += value.byteLength;
          if (onProgress && total) onProgress(received, total);
          controller.enqueue(value);
        }
        controller.close();
      }
    });

    const streamedResponse = new Response(stream, { headers: response.headers });

    // Cache the response if the API is present
    if (cache) {
      const cacheCopy = streamedResponse.clone();
      await cache.put(url, cacheCopy);
    }

    return streamedResponse;
  }

  /**
   * Utility to clear all old versions for this specific manager.
   */
  public async purge(): Promise<void> {
    if (typeof caches !== 'undefined') {
      await caches.delete(this.cacheName);
      L.info(`[WasmManager:${this.name}] Cache purged.`);
    }
  }
}
