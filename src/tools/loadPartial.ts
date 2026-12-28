/** Cache for already fetched and resolved partial templates. */
const partialCache = new Map<string, string>();

/** Loads an HTML partial and inserts it into the selected DOM element. */
export async function loadPartial(path: string, targetSelector: string): Promise<void> {
    await loadPartials([path], targetSelector);
}

/**
 * Loads multiple HTML partials in parallel and inserts them into the target element
 * in the order provided, avoiding race conditions from concurrent `innerHTML` writes.
 */
export async function loadPartials(paths: string[], targetSelector: string): Promise<void> {
    const target = document.querySelector(targetSelector);
    if (!target) {
        throw new Error(`Partial target not found: ${targetSelector}`);
    }
    const htmls = await Promise.all(paths.map((path) => fetchPartial(path)));
    target.innerHTML = htmls.join("\n");
}

/**
 * Fetches a partial template and recursively resolves `<x-include>` tags.
 *
 * Results are cached so nested includes are fetched only once.
 */
async function fetchPartial(path: string): Promise<string> {
    if (partialCache.has(path)) {
        return partialCache.get(path)!;
    }
    const response = await fetch(path);
    if (!response.ok) {
        throw new Error(`Failed to load partial ${path}: ${response.status} ${response.statusText}`);
    }
    let html = await response.text();

    const includeRe = /<x-include\s+src="([^"]+)"\s*><\/x-include>/g;
    const replacements: { from: string; to: string }[] = [];
    let match;
    while ((match = includeRe.exec(html)) !== null) {
        const incPath = match[1];
        const incHtml = await fetchPartial(incPath);
        replacements.push({ from: match[0], to: incHtml });
    }
    for (const { from, to } of replacements) {
        html = html.split(from).join(to);
    }

    partialCache.set(path, html);
    return html;
}
