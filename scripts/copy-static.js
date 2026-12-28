import { cpSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const src = path.join(root, "src");
const dist = path.join(root, "dist");

const DEV_LABEL = "VirtualBox_DEV";

/** Copies static assets into `dist/`, stamps the version, and optionally switches the manifest label to dev. */
export function copyStatic({ dev = false } = {}) {
    cpSync(src, dist, {
        recursive: true,
        filter: (source) => {
            if (source.endsWith(".ts")) return false;
            const relative = path.relative(src, source);
            if (relative === "") return true;
            const parts = relative.split(path.sep);
            if (parts.includes("test")) return false;
            return true;
        },
    });

    const manifestPath = path.join(dist, "manifest.json");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    const { version } = manifest;

    if (dev) {
        manifest.tools = manifest.tools || {};
        manifest.tools.index = manifest.tools.index || {};
        manifest.tools.index.label = DEV_LABEL;
        writeFileSync(manifestPath, JSON.stringify(manifest, null, 4) + "\n");
    }

    // Stamp the manifest version into index.html's <meta name="app-version"> tag so the
    // UI can read it synchronously from the DOM instead of fetching manifest.json at runtime.
    const indexPath = path.join(dist, "index.html");
    const indexHtml = readFileSync(indexPath, "utf8");
    writeFileSync(
        indexPath,
        indexHtml.replace(
            '<meta name="app-version" content="">',
            `<meta name="app-version" content="${version}">`,
        ),
    );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const dev = process.argv.includes("--dev");
    copyStatic({ dev });
}
