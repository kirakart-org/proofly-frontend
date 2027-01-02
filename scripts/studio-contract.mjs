// Exports or verifies the Studio component contract derived from the registry.
//   node scripts/studio-contract.mjs --write [path]
//   node scripts/studio-contract.mjs --check [path]
//   node scripts/studio-contract.mjs --verify <studio-data.json> [...]
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { createServer } from "vite";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const defaultContract = resolve(root, "src/studio/contract/component-contract.v1.json");
const [mode = "--check", ...args] = process.argv.slice(2);

const server = await createServer({
  root,
  configFile: false,
  appType: "custom",
  logLevel: "error",
  esbuild: { jsx: "automatic" },
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true, include: [] },
});

let failed = false;
const fail = (message) => {
  failed = true;
  console.error(message);
};

try {
  const { buildComponentContract } = await server.ssrLoadModule("/src/studio/contract/component-contract.ts");
  const contract = buildComponentContract();

  if (mode === "--write") {
    const targets = args.length ? args.map((p) => resolve(p)) : [defaultContract];
    for (const target of targets) {
      writeFileSync(target, `${JSON.stringify(contract, null, 2)}\n`);
      console.log(`Wrote ${target}`);
    }
  } else if (mode === "--check") {
    const targets = args.length ? args.map((p) => resolve(p)) : [defaultContract];
    for (const target of targets) {
      if (isDeepStrictEqual(JSON.parse(readFileSync(target, "utf8")), contract)) console.log(`Contract up to date: ${target}`);
      else fail(`Contract is out of date: ${target}`);
    }
  } else if (mode === "--verify") {
    const { normalizeStudioData } = await server.ssrLoadModule("/src/studio/data/document.ts");
    const { sectionRegistry } = await server.ssrLoadModule("/src/studio/library/config.ts");
    const { defaultRootProps } = await server.ssrLoadModule("/src/studio/library/root.tsx");
    const fixtureDir = resolve(root, "src/studio/contract/fixtures");
    const files = args.length
      ? args
      : readdirSync(fixtureDir).filter((f) => f.endsWith(".json")).map((f) => resolve(fixtureDir, f));
    if (!files.length) fail("Pass at least one StudioData JSON file.");
    for (const file of files) {
      const parsed = JSON.parse(readFileSync(resolve(file), "utf8"));
      const data = parsed.data ?? parsed;
      const normalized = normalizeStudioData(data);
      const before = failed;
      failed = false;
      if (!isDeepStrictEqual(normalized, data)) fail(`${file}: normalizeStudioData changed the document.`);
      for (const section of data.content ?? []) {
        const defaults = sectionRegistry[section.type]?.defaults ?? {};
        const contractProps = contract.components?.[section.type]?.properties ?? {};
        for (const [key, value] of Object.entries(section.props ?? {})) {
          if (["variant", "tone", "spacing", "anchor", "columns"].includes(key)) continue;
          const sample = defaults[key];
          const generatedDefault = contractProps[key]?.empty;
          const meaningful = typeof value === "string" ? value.length > 0 : typeof value === "object" && value !== null;
          if (
            meaningful &&
            JSON.stringify(value) !== "[]" &&
            isDeepStrictEqual(value, sample) &&
            !isDeepStrictEqual(value, generatedDefault)
          ) {
            fail(`${file}: ${section.type}.${key} matches the sample default.`);
          }
        }
      }
      for (const key of ["title", "description"]) {
        const value = data.root?.props?.[key];
        if (value && value === defaultRootProps[key]) fail(`${file}: root.${key} matches the sample default.`);
      }
      if (!failed) console.log(`Compatible StudioData: ${file} (${data.content.length} sections)`);
      failed = failed || before;
    }
  } else {
    fail(`Unknown mode ${mode}`);
  }
} finally {
  await server.close();
}

process.exit(failed ? 1 : 0);
