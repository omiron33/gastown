#!/usr/bin/env npx tsx
/**
 * gen-standees.ts
 *
 * Codex-driven standee image factory for Cipherphall Card Hunter migration.
 *
 * Two-stage orchestration:
 * 1) GPT-5.2 thinking via Codex to generate optimized image prompts
 * 2) Image rendering via Codex image tool (or fallback to direct API)
 *
 * Usage:
 *   npx tsx scripts/gen-standees.ts [options]
 *
 * Options:
 *   --input <path>     Input batch JSON (default: prompts/standees/batch.json)
 *   --output <path>    Output directory (default: assets/standees)
 *   --character <id>   Generate only specific character by ID
 *   --dry-run          Show prompts without generating images
 *   --use-direct-api   Force direct API instead of Codex image tool
 *   --verbose          Verbose logging
 */

import { spawn, execSync } from "child_process";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import { fileURLToPath } from "url";
import { dirname } from "path";

// ES module compatible __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// ============================================================================
// Types
// ============================================================================

interface CharacterSpec {
  id: string;
  name: string;
  archetype: string;
  description: string;
  accentColors: string[];
  props: string[];
  clothing: string;
  hair: string;
  pose: string;
  expression: string;
  assetType?: "character" | "building";
}

interface BatchConfig {
  version: string;
  description: string;
  defaults: {
    size: string;
    background: string;
    style: string;
  };
  characters: CharacterSpec[];
}

interface StandeeMeta {
  id: string;
  name: string;
  generatedAt: string;
  prompt: string;
  size: string;
  scale: number;
  footprint: { width: number; height: number };
  anchor: { x: number; y: number };
  hasEmissive: boolean;
}

interface GenerationResult {
  success: boolean;
  characterId: string;
  outputPath?: string;
  error?: string;
  retryCount: number;
}

// ============================================================================
// Configuration
// ============================================================================

const STYLE_SCHEMA = `
STYLE RULES (MANDATORY - violating any rule is a failure):
- Chibi proportions: oversized head approximately 40-45% of total body height
- Cyberpunk aesthetic with neon accent colors
- TRANSPARENT BACKGROUND with perfect alpha channel
- Crisp, clean silhouette edges - NO glow bleed outside the character
- NO fog, NO bloom spill, NO particles outside silhouette
- Full body visible, head to feet, vertically centered
- Portrait orientation, character centered horizontally
- Subtle glow effects ONLY INSIDE the character silhouette
- NO environment, NO floor, NO ground plane, NO cast shadows
- NO text, NO logos, NO watermarks, NO UI elements
- Single character only, no duplicates or reflections
- Suitable for cutout/mask extraction
`.trim();

const CRITICAL_SUFFIX = `
CRITICAL REQUIREMENTS (re-emphasize):
- Transparent background with perfect alpha
- Crisp alpha edges with no anti-aliasing bleed
- No glow, particles, or effects bleeding outside silhouette
- Full body centered in frame
`.trim();

const BUILDING_STYLE_SCHEMA = `
BUILDING STYLE RULES (MANDATORY - violating any rule is a failure):
- Chibi cyberpunk sticker aesthetic that matches the NPC standee style
- Transparent background with perfect alpha channel
- Crisp, clean silhouette edges - NO glow bleed outside the shape
- Shallow 3/4 diorama view with camera level (no top-down tilt), NOT strict isometric
- Depth implied with lighting and minor side faces, not heavy perspective taper
- Base edge must be a long, straight horizontal line (flat to the frame)
- No tilted horizon, no perspective skew on the base edge
- No environment, no ground plane, no cast shadows outside the sticker
- High-contrast, readable at small size, clean bold outline
- Suitable for cutout/mask extraction
`.trim();

// ============================================================================
// Utilities
// ============================================================================

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function log(message: string, level: "info" | "warn" | "error" | "debug" = "info"): void {
  const timestamp = new Date().toISOString();
  const prefix = {
    info: "\x1b[36m[INFO]\x1b[0m",
    warn: "\x1b[33m[WARN]\x1b[0m",
    error: "\x1b[31m[ERROR]\x1b[0m",
    debug: "\x1b[90m[DEBUG]\x1b[0m",
  }[level];
  console.log(`${timestamp} ${prefix} ${message}`);
}

function appendToLog(logPath: string, message: string): void {
  const timestamp = new Date().toISOString();
  fs.appendFileSync(logPath, `${timestamp} ${message}\n`);
}

function ensureDir(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

// ============================================================================
// Codex CLI Integration
// ============================================================================

/**
 * Check if Codex CLI is available
 */
function isCodexAvailable(): boolean {
  try {
    execSync("which codex", { stdio: "pipe" });
    return true;
  } catch {
    return false;
  }
}

/**
 * Check if Codex supports image generation tool
 * This probes Codex's capabilities
 */
async function checkCodexImageSupport(): Promise<boolean> {
  try {
    // Try to query codex about its image capabilities
    const result = await runCodexExec(
      `Do you have access to an image generation tool? Reply with only "YES" or "NO".`,
      { timeout: 30000 }
    );
    return result.toLowerCase().includes("yes");
  } catch {
    return false;
  }
}

/**
 * Run a Codex exec command and capture output
 */
async function runCodexExec(
  prompt: string,
  options: { timeout?: number; model?: string } = {}
): Promise<string> {
  const { timeout = 120000, model = "gpt-5.2" } = options;

  return new Promise((resolve, reject) => {
    // Use temp file to capture output via -o flag
    const tempOutputFile = path.join(os.tmpdir(), `codex-out-${Date.now()}.txt`);

    const args = [
      "exec",
      "-m", model,
      "-o", tempOutputFile,
      prompt
    ];

    const proc = spawn("codex", args, {
      stdio: ["pipe", "pipe", "pipe"],
      timeout,
    });

    let stderr = "";

    proc.stderr.on("data", (data) => {
      stderr += data.toString();
    });

    proc.on("close", (code) => {
      if (code === 0) {
        try {
          const output = fs.readFileSync(tempOutputFile, "utf-8");
          fs.unlinkSync(tempOutputFile); // Clean up temp file
          resolve(output.trim());
        } catch (e) {
          reject(new Error(`Failed to read Codex output: ${e}`));
        }
      } else {
        // Clean up temp file on failure too
        try { fs.unlinkSync(tempOutputFile); } catch {}
        reject(new Error(`Codex exec failed (code ${code}): ${stderr}`));
      }
    });

    proc.on("error", (err) => {
      try { fs.unlinkSync(tempOutputFile); } catch {}
      reject(new Error(`Codex exec spawn error: ${err.message}`));
    });
  });
}

/**
 * Alternative: Run codex via shell with heredoc for complex prompts
 */
async function runCodexExecHeredoc(prompt: string, model: string = "gpt-5.2"): Promise<string> {
  return new Promise((resolve, reject) => {
    // Use temp file to capture output via -o flag
    const tempOutputFile = path.join(os.tmpdir(), `codex-heredoc-${Date.now()}.txt`);

    // Use shell to handle heredoc, with -o for output capture
    const shellCmd = `codex exec -m ${model} -o "${tempOutputFile}" <<'PROMPT_EOF'
${prompt}
PROMPT_EOF`;

    const proc = spawn("bash", ["-c", shellCmd], {
      stdio: ["pipe", "pipe", "pipe"],
    });

    let stderr = "";

    proc.stderr.on("data", (data) => {
      stderr += data.toString();
    });

    proc.on("close", (code) => {
      if (code === 0) {
        try {
          const output = fs.readFileSync(tempOutputFile, "utf-8");
          fs.unlinkSync(tempOutputFile);
          resolve(output.trim());
        } catch (e) {
          reject(new Error(`Failed to read Codex heredoc output: ${e}`));
        }
      } else {
        try { fs.unlinkSync(tempOutputFile); } catch {}
        reject(new Error(`Codex heredoc exec failed (code ${code}): ${stderr}`));
      }
    });

    proc.on("error", (err) => {
      try { fs.unlinkSync(tempOutputFile); } catch {}
      reject(new Error(`Codex heredoc spawn error: ${err.message}`));
    });
  });
}

// ============================================================================
// Stage 1: Prompt Orchestration (GPT-5.2 Thinking)
// ============================================================================

function buildCharacterPromptRequest(character: CharacterSpec): string {
  return `
You are an expert image-director using GPT-5.2 with thinking/reasoning capabilities.
Your task: Output ONLY the final image generation prompt. No commentary, no explanation, no markdown.

${STYLE_SCHEMA}

CHARACTER SPECIFICATION:
- Name: ${character.name}
- Archetype: ${character.archetype}
- Description: ${character.description}
- Accent Colors: ${character.accentColors.join(", ")}
- Props/Equipment: ${character.props.join(", ")}
- Clothing: ${character.clothing}
- Hair: ${character.hair}
- Pose: ${character.pose}
- Expression: ${character.expression}

Think through the optimal prompt that:
1. Captures the character's essence and role
2. Enforces all style rules absolutely
3. Uses precise, unambiguous language
4. Prioritizes alpha-channel cleanliness and edge crispness
5. Results in a production-ready game standee asset

Output the final prompt now (no other text):
`.trim();
}

function buildBuildingPromptRequest(building: CharacterSpec): string {
  return `
You are an expert image-director using GPT-5.2 with thinking/reasoning capabilities.
Your task: Output ONLY the final image generation prompt. No commentary, no explanation, no markdown.

${BUILDING_STYLE_SCHEMA}

BUILDING SPECIFICATION:
- Name: ${building.name}
- Type/Archetype: ${building.archetype}
- Description: ${building.description}
- Accent Colors: ${building.accentColors.join(", ")}
- Props/Details: ${building.props.join(", ")}

Think through the optimal prompt that:
1. Captures the building's role and silhouette clearly
2. Enforces a flat, horizontal base edge with camera-level perspective
3. Uses precise, unambiguous language
4. Prioritizes alpha-channel cleanliness and edge crispness
5. Results in a production-ready game standee asset

Output the final prompt now (no other text):
`.trim();
}

async function orchestratePrompt(
  character: CharacterSpec,
  isRetry: boolean = false
): Promise<string> {
  const request =
    character.assetType === "building"
      ? buildBuildingPromptRequest(character)
      : buildCharacterPromptRequest(character);

  log(`Orchestrating prompt for: ${character.name}`, "info");

  try {
    let finalPrompt = await runCodexExecHeredoc(request, "gpt-5.2");

    // Clean up any markdown or extra formatting
    finalPrompt = finalPrompt
      .replace(/^```[a-z]*\n?/gm, "")
      .replace(/\n?```$/gm, "")
      .replace(/^["']|["']$/g, "")
      .trim();

    // Add critical suffix on retry
    if (isRetry) {
      finalPrompt = `${finalPrompt}\n\n${CRITICAL_SUFFIX}`;
    }

    return finalPrompt;
  } catch (error) {
    throw new Error(`Prompt orchestration failed: ${error}`);
  }
}

// ============================================================================
// Stage 2: Image Generation
// ============================================================================

/**
 * Generate image via Codex image tool (preferred)
 */
async function generateImageViaCodex(
  prompt: string,
  outputPath: string,
  size: string = "1024x1536"
): Promise<boolean> {
  const imageRequest = `
You have access to image generation tools. Generate an image with these specifications:

PROMPT:
${prompt}

PARAMETERS:
- Size: ${size}
- Background: transparent (alpha channel)
- Format: PNG
- Quality: high

After generating, save the image to: ${outputPath}

Execute the image generation now and confirm when complete.
`.trim();

  try {
    const result = await runCodexExecHeredoc(imageRequest, "gpt-5.2");

    // Check if file was created
    if (fs.existsSync(outputPath)) {
      return true;
    }

    // Try to extract base64 from response and save manually
    const base64Match = result.match(/data:image\/png;base64,([A-Za-z0-9+/=]+)/);
    if (base64Match) {
      const buffer = Buffer.from(base64Match[1], "base64");
      fs.writeFileSync(outputPath, buffer);
      return true;
    }

    return false;
  } catch (error) {
    log(`Codex image generation failed: ${error}`, "error");
    return false;
  }
}

/**
 * Generate image via direct OpenAI API (fallback)
 * Uses the existing Tauri infrastructure
 */
async function generateImageViaDirect(
  prompt: string,
  outputPath: string,
  size: string = "1024x1536"
): Promise<boolean> {
  log("Using direct API fallback for image generation", "warn");

  // Call our existing generate-image infrastructure via a separate script
  const scriptPath = path.join(__dirname, "direct-image-gen.ts");

  // Create a temporary direct generation script if it doesn't exist
  if (!fs.existsSync(scriptPath)) {
    log("Direct API fallback requires Tauri app running", "error");
    return false;
  }

  try {
    execSync(`npx tsx "${scriptPath}" --prompt "${prompt.replace(/"/g, '\\"')}" --output "${outputPath}" --size "${size}"`, {
      stdio: "inherit",
    });
    return fs.existsSync(outputPath);
  } catch {
    return false;
  }
}

// ============================================================================
// Main Generation Pipeline
// ============================================================================

async function generateStandee(
  character: CharacterSpec,
  outputDir: string,
  config: {
    size: string;
    useDirectApi: boolean;
    dryRun: boolean;
    verbose: boolean;
    logPath: string;
  }
): Promise<GenerationResult> {
  const slug = slugify(character.name);
  const characterDir = path.join(outputDir, slug);
  const albedoPath = path.join(characterDir, "albedo.png");
  const metaPath = path.join(characterDir, "meta.json");
  const promptPath = path.join(characterDir, "prompt.txt");

  let retryCount = 0;
  const maxRetries = 1;

  log(`\n${"=".repeat(60)}`, "info");
  log(`Generating standee: ${character.name} (${character.id})`, "info");
  log(`Output: ${characterDir}`, "info");

  ensureDir(characterDir);

  while (retryCount <= maxRetries) {
    try {
      // Stage 1: Prompt Orchestration
      log("Stage 1: Orchestrating prompt via GPT-5.2 thinking...", "info");
      const finalPrompt = await orchestratePrompt(character, retryCount > 0);

      if (config.verbose) {
        log(`Generated prompt:\n${finalPrompt}`, "debug");
      }

      // Save prompt
      fs.writeFileSync(promptPath, finalPrompt);
      log(`Saved prompt to: ${promptPath}`, "info");

      if (config.dryRun) {
        log("Dry run - skipping image generation", "info");
        return {
          success: true,
          characterId: character.id,
          outputPath: characterDir,
          retryCount,
        };
      }

      // Stage 2: Image Generation
      log("Stage 2: Generating image...", "info");

      let success = false;

      if (!config.useDirectApi) {
        // Try Codex image tool first
        success = await generateImageViaCodex(finalPrompt, albedoPath, config.size);
      }

      if (!success && config.useDirectApi) {
        // Fallback to direct API
        success = await generateImageViaDirect(finalPrompt, albedoPath, config.size);
      }

      if (!success) {
        throw new Error("Image generation failed - no output file created");
      }

      // Write metadata
      const meta: StandeeMeta = {
        id: character.id,
        name: character.name,
        generatedAt: new Date().toISOString(),
        prompt: finalPrompt,
        size: config.size,
        scale: 1.0,
        footprint: { width: 1, height: 1 },
        anchor: { x: 0.5, y: 0.0 }, // Bottom-center anchor
        hasEmissive: false,
      };

      fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2));
      log(`Saved metadata to: ${metaPath}`, "info");

      log(`SUCCESS: Generated standee for ${character.name}`, "info");
      appendToLog(config.logPath, `SUCCESS: ${character.id} -> ${characterDir}`);

      return {
        success: true,
        characterId: character.id,
        outputPath: characterDir,
        retryCount,
      };

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      log(`Attempt ${retryCount + 1} failed: ${errorMsg}`, "error");
      appendToLog(config.logPath, `FAILED (attempt ${retryCount + 1}): ${character.id} - ${errorMsg}`);

      retryCount++;

      if (retryCount <= maxRetries) {
        log(`Retrying with stricter prompt constraints...`, "warn");
      }
    }
  }

  return {
    success: false,
    characterId: character.id,
    error: `Failed after ${maxRetries + 1} attempts`,
    retryCount,
  };
}

function resolveImageSize(character: CharacterSpec, defaultSize: string): string {
  if (character.assetType === "building") {
    return "2048x2048";
  }
  return defaultSize;
}

// ============================================================================
// CLI Entry Point
// ============================================================================

async function main(): Promise<void> {
  const args = process.argv.slice(2);

  // Parse arguments
  const getArg = (name: string, defaultValue: string): string => {
    const idx = args.indexOf(`--${name}`);
    return idx >= 0 && args[idx + 1] ? args[idx + 1] : defaultValue;
  };

  const hasFlag = (name: string): boolean => args.includes(`--${name}`);

  const inputPath = getArg("input", "prompts/standees/batch.json");
  const outputDir = getArg("output", "assets/standees");
  const characterFilter = getArg("character", "");
  const dryRun = hasFlag("dry-run");
  const useDirectApi = hasFlag("use-direct-api");
  const verbose = hasFlag("verbose");
  const logPath = "logs/standee-gen.log";

  // Resolve paths relative to project root
  const projectRoot = path.resolve(__dirname, "..");
  const resolvedInput = path.resolve(projectRoot, inputPath);
  const resolvedOutput = path.resolve(projectRoot, outputDir);
  const resolvedLogPath = path.resolve(projectRoot, logPath);

  log("=".repeat(60), "info");
  log("CIPHERPHALL STANDEE GENERATOR", "info");
  log("Codex-driven image factory with GPT-5.2 thinking", "info");
  log("=".repeat(60), "info");

  // Ensure log directory exists
  ensureDir(path.dirname(resolvedLogPath));
  appendToLog(resolvedLogPath, `\n${"=".repeat(40)}\nRun started: ${new Date().toISOString()}`);

  // Check Codex availability
  log("Checking Codex CLI availability...", "info");
  if (!isCodexAvailable()) {
    log("Codex CLI not found. Please install: npm install -g @anthropic/codex", "error");
    process.exit(1);
  }
  log("Codex CLI: Available", "info");

  // Check image tool support
  log("Checking Codex image tool support...", "info");
  const hasImageSupport = await checkCodexImageSupport();
  if (hasImageSupport) {
    log("Codex image tool: Supported", "info");
  } else {
    log("Codex image tool: Not available (will use prompt orchestration only)", "warn");
    if (!useDirectApi) {
      log("Use --use-direct-api flag to enable fallback to direct API", "warn");
    }
  }

  // Load batch config
  log(`Loading batch config: ${resolvedInput}`, "info");
  if (!fs.existsSync(resolvedInput)) {
    log(`Batch file not found: ${resolvedInput}`, "error");
    process.exit(1);
  }

  const batchConfig: BatchConfig = JSON.parse(fs.readFileSync(resolvedInput, "utf-8"));
  log(`Loaded ${batchConfig.characters.length} characters from batch`, "info");

  // Filter characters if specified
  let characters = batchConfig.characters;
  if (characterFilter) {
    characters = characters.filter((c) => c.id === characterFilter);
    if (characters.length === 0) {
      log(`Character not found: ${characterFilter}`, "error");
      process.exit(1);
    }
    log(`Filtered to character: ${characterFilter}`, "info");
  }

  // Process each character
  const results: GenerationResult[] = [];

  for (const character of characters) {
    const imageSize = resolveImageSize(character, batchConfig.defaults.size);
    const result = await generateStandee(character, resolvedOutput, {
      size: imageSize,
      useDirectApi: useDirectApi || !hasImageSupport,
      dryRun,
      verbose,
      logPath: resolvedLogPath,
    });
    results.push(result);
  }

  // Summary
  log("\n" + "=".repeat(60), "info");
  log("GENERATION COMPLETE", "info");
  log("=".repeat(60), "info");

  const succeeded = results.filter((r) => r.success);
  const failed = results.filter((r) => !r.success);

  log(`Total: ${results.length}`, "info");
  log(`Succeeded: ${succeeded.length}`, "info");
  log(`Failed: ${failed.length}`, failed.length > 0 ? "error" : "info");

  if (failed.length > 0) {
    log("\nFailed characters:", "error");
    for (const f of failed) {
      log(`  - ${f.characterId}: ${f.error}`, "error");
    }
  }

  if (succeeded.length > 0) {
    log("\nGenerated standees:", "info");
    for (const s of succeeded) {
      log(`  - ${s.characterId}: ${s.outputPath}`, "info");
    }
  }

  appendToLog(resolvedLogPath, `Run complete: ${succeeded.length}/${results.length} succeeded`);

  process.exit(failed.length > 0 ? 1 : 0);
}

// Run
main().catch((error) => {
  log(`Fatal error: ${error}`, "error");
  process.exit(1);
});
