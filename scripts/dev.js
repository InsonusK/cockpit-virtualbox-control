import { rmSync, watch } from "node:fs";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { copyStatic } from "./copy-static.js";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const src = path.join(root, "src");
const dist = path.join(root, "dist");

rmSync(dist, { recursive: true, force: true });
copyStatic({ dev: true });
console.log("[dev] initial static assets copied (label: VirtualBox_DEV)");

const tscBin = path.join(root, "node_modules", ".bin", "tsc");
const tsc = spawn(tscBin, ["--watch", "--preserveWatchOutput"], {
    cwd: root,
    stdio: "inherit",
});

let timer = null;
const watcher = watch(src, { recursive: true }, (_event, filename) => {
    if (!filename) return;
    if (filename.endsWith(".ts")) return;
    const parts = filename.split(path.sep);
    if (parts.includes("test")) return;

    clearTimeout(timer);
    timer = setTimeout(() => {
        try {
            copyStatic({ dev: true });
            console.log(`[dev] static updated (${filename}, label: VirtualBox_DEV)`);
        } catch (err) {
            console.error("[dev] failed to copy static assets:", err);
        }
    }, 100);
});

function shutdown(signal) {
    clearTimeout(timer);
    watcher.close();
    if (!tsc.killed) {
        tsc.kill(signal);
    }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

tsc.on("exit", (code, signal) => {
    clearTimeout(timer);
    watcher.close();
    if (signal) {
        process.kill(process.pid, signal);
    } else {
        process.exit(code ?? 0);
    }
});
