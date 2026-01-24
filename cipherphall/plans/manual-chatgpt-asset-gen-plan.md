---
title: Manual ChatGPT Asset Generation Workflow
formula: manual-chatgpt-asset-gen
type: plan
version: 1
priority: 22
convoy:
  name: "Manual ChatGPT Asset Gen"
  threat_level: standard
phases:
  - id: phase-1
  - id: phase-2
    needs: [phase-1]
  - id: phase-3
    needs: [phase-2]
---

# Manual ChatGPT Asset Generation Workflow

> **Status:** Planned
> **Goal:** Enable cost-free production asset generation by packaging prompts for manual ChatGPT submission, bypassing API costs for final stickers and standee images.

## Problem

- OpenAI API image generation costs add up for production assets
- ChatGPT Plus subscription includes unlimited image generation
- We need a workflow to batch prompts → manual gen → import results

## Outcomes

- Export tool generates prompt packages ready for ChatGPT
- Clear naming convention links generated images back to assets
- Import tool matches downloaded images to asset records
- Sticker and standee final art can be generated at zero marginal cost

---

## Phase 1: Prompt Export System

### 1.1 Prompt Package Format

```
_export/chatgpt-batch-YYYYMMDD-HHMMSS/
├── manifest.json           # Asset IDs, prompts, expected filenames
├── prompts/
│   ├── 001_npc-lira.txt    # Individual prompt files
│   ├── 002_npc-kira.txt
│   └── ...
└── README.md               # Instructions for ChatGPT workflow
```

### 1.2 Manifest Schema

```typescript
interface ChatGPTBatchManifest {
  exportedAt: string;
  totalAssets: number;
  assets: {
    index: number;           // 001, 002, etc.
    assetId: string;         // "npc_named_lira_a"
    assetType: "standee" | "sticker" | "token";
    promptFile: string;      // "prompts/001_npc-lira.txt"
    expectedFilename: string; // "001_npc-lira.png"
    sizeClass?: string;
    tags?: string[];
  }[];
}
```

### 1.3 Export UI

Add to Admin Asset Pipeline screen:
- "Export for ChatGPT" button (batch selection)
- Exports selected assets with approved prompts
- Opens export folder in Finder

- [ ] Create ChatGPT batch export manifest schema
- [ ] Add export function to asset pipeline
- [ ] Generate README with ChatGPT workflow instructions
- [ ] Add "Export for ChatGPT" button to Admin Asset Pipeline UI

---

## Phase 2: ChatGPT Workflow Instructions

### 2.1 README Template

```markdown
# ChatGPT Asset Generation Batch

Exported: {timestamp}
Assets: {count}

## Workflow

1. Open ChatGPT (chatgpt.com)
2. For each prompt file in `prompts/`:
   - Copy the prompt text
   - Paste into ChatGPT
   - Download the generated image
   - Save as the filename shown (e.g., `001_npc-lira.png`)
3. Place all downloaded images in the `output/` folder
4. Run the import command in Cipherphall

## Prompts

| # | Asset | Filename |
|---|-------|----------|
{table}

## Tips

- Use "Generate image:" prefix if ChatGPT doesn't auto-generate
- If image doesn't match style, ask for "low-poly stylized game art"
- Save images at highest resolution offered
```

- [ ] Create README template with clear workflow steps
- [ ] Include prompt table with asset mapping
- [ ] Add troubleshooting tips for common ChatGPT issues

---

## Phase 3: Import System

### 3.1 Import Workflow

1. User places generated images in `output/` folder
2. Import tool reads manifest and matches filenames
3. Images are validated (dimensions, format)
4. Matched images copied to asset pipeline locations
5. Asset state updated to `image_ready`

### 3.2 Import UI

Add to Admin Asset Pipeline:
- "Import ChatGPT Batch" button
- Shows match status (found/missing/extra)
- Preview matched images before import
- One-click import all matched

- [ ] Create import function that reads manifest and matches images
- [ ] Validate imported images (PNG, dimensions)
- [ ] Copy matched images to asset pipeline paths
- [ ] Update asset state to image_ready on successful import
- [ ] Add "Import ChatGPT Batch" button to UI
- [ ] Show import preview with match status

---

## File Changes Summary

| File | Action | Phase |
|------|--------|-------|
| `src/app/assetPipeline/chatgptExport.ts` | Create | 1 |
| `src/app/screens/AdminAssetPipelineScreen.tsx` | Add export/import buttons | 1, 3 |
| `src/app/assetPipeline/chatgptImport.ts` | Create | 3 |

---

## Usage Example

```bash
# 1. Select assets in Admin Asset Pipeline
# 2. Click "Export for ChatGPT"
# 3. Opens folder: _export/chatgpt-batch-20260122-120000/

# 4. Manual ChatGPT workflow (in browser)
# 5. Save images to output/ folder

# 6. Click "Import ChatGPT Batch" in UI
# 7. Select the batch folder
# 8. Review matches, click Import
```

---

## Cost Comparison

| Method | Cost per Image | 100 Images |
|--------|---------------|------------|
| OpenAI API (DALL-E 3) | ~$0.04-0.12 | $4-12 |
| ChatGPT Plus Manual | $0 (subscription) | $0 |

For production batches of 50+ final assets, manual workflow saves significant cost.

---

## Dependencies

- `standee-asset-pipeline-rebuild-plan.md` - Asset state management
- `unified-asset-pipeline-plan.md` - Pipeline integration

---

## Risks & Mitigations

- **Filename mismatch** → Clear naming convention, manifest validation
- **Image quality variance** → Include style guide in prompts
- **Manual tedium** → Batch in groups of 10-20 for manageable sessions
