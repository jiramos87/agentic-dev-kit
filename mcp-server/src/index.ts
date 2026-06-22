#!/usr/bin/env node
/**
 * agentic-dev-kit MCP server (stdio).
 * Three small, honest tools for building TS / Nest / Next apps with agents:
 *   - schema_introspect : parse a Prisma schema into models + fields
 *   - scaffold_exhibit  : emit a portfolio exhibit (Project) record template
 *   - deploy_status     : probe deploy URLs (HTTP status + latency)
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { readFile } from "node:fs/promises";

const server = new McpServer({ name: "agentic-dev-kit", version: "0.1.0" });

function json(value: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }] };
}
function fail(message: string) {
  return { content: [{ type: "text" as const, text: message }], isError: true };
}

// --- 1. schema_introspect ---------------------------------------------------
server.tool(
  "schema_introspect",
  "Parse a Prisma schema file and return its models and fields as JSON.",
  { schemaPath: z.string().default("prisma/schema.prisma").describe("Path to the Prisma schema file") },
  async ({ schemaPath }) => {
    let src: string;
    try {
      src = await readFile(schemaPath, "utf8");
    } catch (e) {
      return fail(`Could not read ${schemaPath}: ${(e as Error).message}`);
    }
    return json({ schemaPath, models: parsePrismaModels(src) });
  },
);

// --- 2. scaffold_exhibit ----------------------------------------------------
server.tool(
  "scaffold_exhibit",
  "Return a portfolio exhibit (Project) record template as JSON, ready to seed.",
  {
    name: z.string().describe("Display name of the exhibit"),
    slug: z.string().optional().describe("URL slug (defaults to a slugified name)"),
    kind: z.enum(["WEB_APP", "TOOLING", "CASE_STUDY"]).default("WEB_APP"),
    repoPublic: z.boolean().default(true).describe("Whether the repo is public (drives the visibility badge)"),
  },
  async ({ name, slug, kind, repoPublic }) => {
    return json({
      slug: slug ?? slugify(name),
      name,
      tagline: "",
      problem: "",
      stack: [],
      toolsUsed: [],
      liveUrl: null,
      repoUrl: null,
      repoPublic,
      prdUrl: null,
      buildStory: "",
      metrics: {},
      timeline: [],
      screenshots: [],
      status: "BUILDING",
      kind,
      featured: false,
    });
  },
);

// --- 3. deploy_status -------------------------------------------------------
server.tool(
  "deploy_status",
  "Probe one or more deploy URLs and report HTTP status and latency (e.g. the web app and an api health endpoint).",
  { urls: z.array(z.string().url()).min(1).describe("URLs to probe") },
  async ({ urls }) => {
    const results = await Promise.all(
      urls.map(async (url) => {
        const start = Date.now();
        try {
          const res = await fetch(url, { method: "GET" });
          return { url, ok: res.ok, status: res.status, ms: Date.now() - start };
        } catch (e) {
          return { url, ok: false, error: (e as Error).message, ms: Date.now() - start };
        }
      }),
    );
    return json(results);
  },
);

// --- helpers ----------------------------------------------------------------
function parsePrismaModels(src: string) {
  const models: { name: string; fields: { name: string; type: string }[] }[] = [];
  const modelRe = /model\s+(\w+)\s*\{([^}]*)\}/g;
  let match: RegExpExecArray | null;
  while ((match = modelRe.exec(src))) {
    const [, name, body] = match;
    const fields = body
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("//") && !line.startsWith("@@"))
      .map((line) => {
        const [fieldName, type] = line.split(/\s+/);
        return { name: fieldName, type: type ?? "" };
      })
      .filter((f) => f.name && f.type);
    models.push({ name, fields });
  }
  return models;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const transport = new StdioServerTransport();
await server.connect(transport);
