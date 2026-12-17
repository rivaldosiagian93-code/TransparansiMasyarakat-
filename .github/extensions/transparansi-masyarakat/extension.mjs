// Extension: transparansi-masyarakat
// Membuka pratinjau portal bansos TransparansiMasyarakat.
//
// extension.json declares this canvas and its actions, so the canvas is listed
// without starting this process; the process starts when the canvas is first
// opened. This entry point registers the canvas from that same declaration, so
// the two cannot drift apart: declare the canvas's actions and input schemas in
// extension.json, and add a handler below for each declared action. To add
// another canvas, declare it in extension.json and register it with its own
// createCanvas call below; every declared canvas must be registered.
// extension.json accepts only the $schema, schemaVersion, version, initialization,
// tools, canvases, and commands fields; any other field turns on-demand loading
// off.
//
// This single-file skeleton is a starting point. For more complex canvases
// (multiple actions with non-trivial logic, shared state, a custom renderer,
// etc.) prefer splitting things out: move each action handler into its own
// function, extract `open`/`onClose` into helpers, and pull large units
// (renderer assets, schema definitions, shared utilities) into sibling files
// imported from this entry point. Keep extension.mjs focused on wiring.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createCanvas, joinSession } from "@github/copilot-sdk/extension";
import { CanvasError } from "@github/copilot-sdk/extension";
import path from "node:path";
import manifest from "./extension.json" with { type: "json" };

const servers = new Map();

async function startServer(workingDirectory) {
    const htmlPath = path.resolve(workingDirectory, "index.html");
    const server = createServer((req, res) => {
        if (req.method !== "GET" || (req.url !== "/" && req.url !== "/index.html")) {
            res.writeHead(404);
            res.end("Not found");
            return;
        }
        readFile(htmlPath).then((html) => {
            res.writeHead(200, {
                "Content-Type": "text/html; charset=utf-8",
                "Cache-Control": "no-store",
                "X-Content-Type-Options": "nosniff",
            });
            res.end(html);
        }).catch(() => {
            res.writeHead(500);
            res.end("Tidak dapat membaca index.html dari workspace.");
        });
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    const port = typeof address === "object" && address ? address.port : 0;
    return { server, url: `http://127.0.0.1:${port}/` };
}

const actionHandlers = {
    describe_portal: async () => {
        return {
            purpose: "Portal bansos desa untuk pencarian data tersamarkan, usulan, sanggahan, cek mandiri, dan status laporan.",
            files: ["Code.gs", "index.html", "README.md"],
            deployment: "Google Sheets dan Google Apps Script perlu disiapkan serta diterbitkan oleh pemilik akun Google.",
        };
    },
};

const [declaration] = manifest.canvases;

await joinSession({
    canvases: { definitions: [
        createCanvas({
            ...declaration,
            actions: declaration.actions?.map((action) => {
                const handler = Object.hasOwn(actionHandlers, action.name)
                    ? actionHandlers[action.name]
                    : undefined;
                if (typeof handler !== "function") {
                    throw new Error(`No handler for action "${action.name}" declared in extension.json`);
                }
                return { ...action, handler };
            }),
            open: async (ctx) => {
                let entry = servers.get(ctx.instanceId);
                if (!entry) {
                    try {
                        entry = await startServer(ctx.workingDirectory);
                    } catch (error) {
                        throw new CanvasError("preview_start_failed", `Tidak dapat membuka pratinjau: ${error.message}`);
                    }
                    servers.set(ctx.instanceId, entry);
                }
                return {
                    title: "Pratinjau TransparansiMasyarakat",
                    url: entry.url,
                };
            },
            onClose: async (ctx) => {
                const entry = servers.get(ctx.instanceId);
                if (entry) {
                    servers.delete(ctx.instanceId);
                    await new Promise((resolve) => entry.server.close(() => resolve()));
                }
            },
        }),
    ] },
});
