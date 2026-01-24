import { readFile, access } from "node:fs/promises";
import { resolve } from "node:path";

const manifestPath = resolve("assets/manifests/assets.json");
const raw = await readFile(manifestPath, "utf-8");
const manifest = JSON.parse(raw);

const missing = [];
const missingMeta = [];
const budgetViolations = [];
const missingBudgets = [];
const triangleBudgetByCategory = {
  building: 20000,
  prop: 8000,
  npc: 12000,
  ice: 10000,
  marker: 2000,
  unknown: 5000,
};
const textureBudgetByCategory = {
  building: 2048,
  prop: 1024,
  npc: 2048,
  ice: 1024,
  marker: 512,
  unknown: 1024,
};
for (const asset of manifest.assets ?? []) {
  // Skip assets with null paths or pending status (awaiting generation)
  if (asset.path === null || asset.status === "pending") {
    continue;
  }
  const path = resolve(asset.path);
  try {
    await access(path);
  } catch {
    missing.push(asset.path);
  }
  if (!asset.license || !asset.collider || !Array.isArray(asset.tags) || asset.tags.length === 0) {
    missingMeta.push(asset.id);
  }
  if (typeof asset.triangles === "number") {
    const budget = triangleBudgetByCategory[asset.category] ?? triangleBudgetByCategory.unknown;
    if (asset.triangles > budget) {
      budgetViolations.push(`${asset.id} triangles ${asset.triangles} > ${budget}`);
    }
  } else {
    missingBudgets.push(`${asset.id} triangles`);
  }
  if (typeof asset.textureMax === "number") {
    const budget = textureBudgetByCategory[asset.category] ?? textureBudgetByCategory.unknown;
    if (asset.textureMax > budget) {
      budgetViolations.push(`${asset.id} texture ${asset.textureMax} > ${budget}`);
    }
  } else {
    missingBudgets.push(`${asset.id} textureMax`);
  }
}

if (missing.length > 0) {
  console.error("Missing asset files:");
  missing.forEach((path) => console.error(`- ${path}`));
  process.exit(1);
}

if (missingMeta.length > 0) {
  console.error("Assets missing license/collider/tags metadata:");
  missingMeta.forEach((id) => console.error(`- ${id}`));
  process.exit(1);
}

if (budgetViolations.length > 0) {
  console.error("Assets exceeding budget targets:");
  budgetViolations.forEach((entry) => console.error(`- ${entry}`));
  process.exit(1);
}

if (missingBudgets.length > 0) {
  console.warn("Assets missing budget metadata (triangles/textureMax):");
  missingBudgets.forEach((entry) => console.warn(`- ${entry}`));
}

console.log(`Asset manifest OK (${manifest.assets?.length ?? 0} assets).`);
