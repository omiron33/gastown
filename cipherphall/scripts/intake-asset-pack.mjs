import { access, copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { execSync } from "node:child_process";

const manifestPath = resolve("assets/manifests/assets.json");

const PACKS = {
  "kenney-space-station-kit": {
    source: "Kenney Space Station Kit",
    license: "CC0",
    attribution: "Kenney",
    vendorRoot: resolve("assets/vendor/kenney/space-station-kit"),
    rawDir: resolve("assets/vendor/kenney/space-station-kit/raw"),
    zipPath: resolve("assets/vendor/kenney/space-station-kit/kenney_space-station-kit.zip"),
    licenseFile: resolve("assets/vendor/kenney/space-station-kit/raw/License.txt"),
    exports: [
      {
        id: "bld_space_wall_door_wide_a",
        sourcePath: "Models/GLB format/wall-door-wide.glb",
        destPath: "assets/exported/glb/buildings/bld_space_wall_door_wide_a.glb",
        category: "building",
        pivot: "base",
        collider: "box",
        tags: ["building", "wall", "door"],
      },
      {
        id: "bld_space_wall_window_a",
        sourcePath: "Models/GLB format/wall-window.glb",
        destPath: "assets/exported/glb/buildings/bld_space_wall_window_a.glb",
        category: "building",
        pivot: "base",
        collider: "box",
        tags: ["building", "wall", "window"],
      },
      {
        id: "bld_space_wall_corner_a",
        sourcePath: "Models/GLB format/wall-corner.glb",
        destPath: "assets/exported/glb/buildings/bld_space_wall_corner_a.glb",
        category: "building",
        pivot: "base",
        collider: "box",
        tags: ["building", "wall", "corner"],
      },
      {
        id: "kit_interior_floor_a",
        sourcePath: "Models/GLB format/floor.glb",
        destPath: "assets/exported/glb/props/kit_interior_floor_a.glb",
        category: "prop",
        pivot: "base",
        collider: "box",
        tags: ["interior", "floor"],
      },
      {
        id: "kit_interior_wall_a",
        sourcePath: "Models/GLB format/wall-detail.glb",
        destPath: "assets/exported/glb/props/kit_interior_wall_a.glb",
        category: "prop",
        pivot: "base",
        collider: "box",
        tags: ["interior", "wall"],
      },
      {
        id: "kit_interior_door_a",
        sourcePath: "Models/GLB format/wall-door.glb",
        destPath: "assets/exported/glb/props/kit_interior_door_a.glb",
        category: "prop",
        pivot: "base",
        collider: "box",
        tags: ["interior", "door"],
      },
    ],
  },
  "kenney-blocky-characters": {
    source: "Kenney Blocky Characters",
    license: "CC0",
    attribution: "Kenney",
    vendorRoot: resolve("assets/vendor/kenney/blocky-characters"),
    rawDir: resolve("assets/vendor/kenney/blocky-characters/raw"),
    zipPath: resolve("assets/vendor/kenney/blocky-characters/kenney_blocky-characters_20.zip"),
    licenseFile: resolve("assets/vendor/kenney/blocky-characters/raw/License.txt"),
    exports: [
      {
        id: "npc_blocky_a",
        sourcePath: "Models/GLB format/character-a.glb",
        destPath: "assets/exported/glb/npcs/npc_blocky_a.glb",
        category: "npc",
        pivot: "base",
        collider: "capsule",
        tags: ["npc", "character"],
      },
      {
        id: "npc_blocky_b",
        sourcePath: "Models/GLB format/character-b.glb",
        destPath: "assets/exported/glb/npcs/npc_blocky_b.glb",
        category: "npc",
        pivot: "base",
        collider: "capsule",
        tags: ["npc", "character"],
      },
      {
        id: "npc_blocky_c",
        sourcePath: "Models/GLB format/character-c.glb",
        destPath: "assets/exported/glb/npcs/npc_blocky_c.glb",
        category: "npc",
        pivot: "base",
        collider: "capsule",
        tags: ["npc", "character"],
      },
    ],
  },
  "quaternius-cyberpunk-game-kit": {
    source: "Quaternius Cyberpunk Game Kit",
    license: "CC0",
    attribution: "Quaternius",
    vendorRoot: resolve("assets/vendor/quaternius/cyberpunk-game-kit"),
    rawDir: resolve("assets/vendor/quaternius/cyberpunk-game-kit/raw"),
    downloads: [
      {
        id: "qtr_cyberpunk_door_a",
        fileId: "1rAwx2URbuX9DeqNXOQMiBn-ArTtopaRI",
        filename: "Door.gltf",
        destPath: "assets/exported/gltf/props/qtr_cyberpunk_door_a.gltf",
        category: "prop",
        pivot: "base",
        collider: "box",
        tags: ["prop", "door", "cyberpunk"],
      },
      {
        id: "qtr_cyberpunk_computer_a",
        fileId: "1l8LhvW6D3rqgW68wdZTgNIZSXt6y1hRb",
        filename: "Computer.gltf",
        destPath: "assets/exported/gltf/props/qtr_cyberpunk_computer_a.gltf",
        category: "prop",
        pivot: "base",
        collider: "box",
        tags: ["prop", "computer", "cyberpunk"],
      },
      {
        id: "qtr_cyberpunk_antenna_a",
        fileId: "1YhIftWvLIeHwCosQCuG7zFbiVXNetERr",
        filename: "Antenna_1.gltf",
        destPath: "assets/exported/gltf/props/qtr_cyberpunk_antenna_a.gltf",
        category: "prop",
        pivot: "base",
        collider: "box",
        tags: ["prop", "antenna", "cyberpunk"],
      },
      {
        id: "qtr_cyberpunk_character_a",
        fileId: "1s_mUK4qNGhjNERlXb0gb65QPBedmGBF1",
        filename: "Character.gltf",
        destPath: "assets/exported/gltf/npcs/qtr_cyberpunk_character_a.gltf",
        category: "npc",
        pivot: "base",
        collider: "capsule",
        tags: ["npc", "character", "cyberpunk"],
      },
    ],
    licenseDownload: {
      fileId: "1-hNes9woutDvbaJCpPYOKJlvO_cTMSU8",
      filename: "License.txt",
    },
  },
};

const DEFAULT_PACKS = [
  "kenney-space-station-kit",
  "kenney-blocky-characters",
  "quaternius-cyberpunk-game-kit",
];

const ensureDir = async (path) => {
  await mkdir(path, { recursive: true });
};

const ensureExtracted = async (pack) => {
  if (existsSync(pack.rawDir)) {
    return;
  }
  if (!existsSync(pack.zipPath)) {
    throw new Error(`Missing zip for ${pack.source}: ${pack.zipPath}`);
  }
  await ensureDir(pack.rawDir);
  execSync(`unzip -q -o "${pack.zipPath}" -d "${pack.rawDir}"`);
};

const copyIfMissing = async (from, to) => {
  if (existsSync(to)) {
    return false;
  }
  await ensureDir(dirname(to));
  await copyFile(from, to);
  return true;
};

const downloadFile = async (url, destPath) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to download ${url}: ${response.status}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  await ensureDir(dirname(destPath));
  await writeFile(destPath, buffer);
};

const downloadGDriveFile = async (fileId, destPath) => {
  const url = `https://drive.google.com/uc?export=download&id=${fileId}`;
  await downloadFile(url, destPath);
};

const loadManifest = async () => {
  const raw = await readFile(manifestPath, "utf-8");
  return JSON.parse(raw);
};

const writeManifest = async (manifest) => {
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
};

const addAssetEntry = (manifest, entry) => {
  if (manifest.assets.some((asset) => asset.id === entry.id)) {
    return false;
  }
  manifest.assets.push(entry);
  return true;
};

const intakeKenneyPack = async (pack) => {
  await ensureExtracted(pack);
  await ensureDir(pack.vendorRoot);
  if (pack.licenseFile) {
    await copyIfMissing(pack.licenseFile, resolve(pack.vendorRoot, "LICENSE.txt"));
  }

  const manifest = await loadManifest();
  for (const asset of pack.exports) {
    const sourcePath = resolve(pack.rawDir, asset.sourcePath);
    const destPath = resolve(asset.destPath);
    await copyIfMissing(sourcePath, destPath);
    addAssetEntry(manifest, {
      id: asset.id,
      path: asset.destPath,
      category: asset.category,
      scale: 1.0,
      pivot: asset.pivot,
      source: pack.source,
      license: pack.license,
      attribution: pack.attribution,
      collider: asset.collider,
      tags: asset.tags,
      lod: null,
    });
  }
  await writeManifest(manifest);
};

const intakeQuaterniusPack = async (pack) => {
  await ensureDir(pack.rawDir);
  if (pack.licenseDownload) {
    const licensePath = resolve(pack.rawDir, pack.licenseDownload.filename);
    if (!existsSync(licensePath)) {
      await downloadGDriveFile(pack.licenseDownload.fileId, licensePath);
    }
    await copyIfMissing(licensePath, resolve(pack.vendorRoot, "LICENSE.txt"));
  }

  const manifest = await loadManifest();
  for (const asset of pack.downloads) {
    const rawPath = resolve(pack.rawDir, asset.filename);
    if (!existsSync(rawPath)) {
      await downloadGDriveFile(asset.fileId, rawPath);
    }
    const destPath = resolve(asset.destPath);
    await copyIfMissing(rawPath, destPath);
    addAssetEntry(manifest, {
      id: asset.id,
      path: asset.destPath,
      category: asset.category,
      scale: 1.0,
      pivot: asset.pivot,
      source: pack.source,
      license: pack.license,
      attribution: pack.attribution,
      collider: asset.collider,
      tags: asset.tags,
      lod: null,
    });
  }
  await writeManifest(manifest);
};

const run = async () => {
  const argv = process.argv.slice(2);
  const packs = [];
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--pack") {
      packs.push(argv[i + 1]);
      i += 1;
    } else if (argv[i] === "--all") {
      packs.push(...DEFAULT_PACKS);
    }
  }

  const targetPacks = packs.length > 0 ? packs : DEFAULT_PACKS;
  for (const packName of targetPacks) {
    const pack = PACKS[packName];
    if (!pack) {
      throw new Error(`Unknown pack: ${packName}`);
    }
    if (packName.startsWith("kenney")) {
      await intakeKenneyPack(pack);
    } else if (packName.startsWith("quaternius")) {
      await intakeQuaterniusPack(pack);
    }
  }
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
