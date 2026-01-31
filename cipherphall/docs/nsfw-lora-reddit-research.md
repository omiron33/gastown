# NSFW LoRA Research Summary

Research compiled from Reddit discussions, Civitai community guides, and Stable Diffusion forums (January 2026).

## Executive Summary

This document synthesizes best practices for NSFW content generation using LoRAs across Flux, SDXL, and Pony Diffusion models. Key findings include optimal weight ranges (0.5-0.9), strategic LoRA stacking techniques, and anatomy-specific recommendations.

---

## 1. Top Recommended LoRAs by Use Case

### Anatomy & Body Detail

**Hands Fix:**
- **Hands Repair V5** - Multi-checkpoint compatibility, weight: 0.6-0.9
  - Source: [Tensor.Art](https://tensor.art/models/740591463206909856)
- **ClearHandsXL** (SDXL) - Enhanced hand detail without character changes, weight: 2.0
  - Source: [Civitai](https://civitai.com/models/132884/clearhandsxl)
- **Good Hands (EnvyBetterHands)** - Popular Civitai fix for bad hands in otherwise good images

**Anatomy Improvement:**
- **Bad Anatomy SD XL Negative LORA** - Trained on 10k+ "bad anatomy" images, used in negative prompt
  - Source: [Civitai](https://civitai.com/models/430961/bad-anatomy-sd-xl-negative-lora-improved-anatomy-for-xl-models)
- **TrsgrXL** - Transgender/male anatomy specialization, semi-realistic + stylized
  - Source: [Civitai](https://civitai.com/models/1914100/trsgrxl)
- **AndroFlux** - Male anatomy accuracy (frontal nudity), weight: 1.0, guidance: 3.5
  - Source: [Shakker AI](https://www.shakker.ai/modelinfo/7e40a71b2a82480faadbaeb439a378ce/AndroFlux)

### Detail Enhancement

**SD 1.5:**
- **Add More Details** - Weight: 0.5-1.0 (can go lower for subtle effects)
  - Source: [Civitai](https://civitai.com/models/82098/add-more-details-detail-enhancer-tweaker-lora)
- **Detail Tweaker LoRA** - Weight range: -2 to +2 (positive = more detail)
  - Source: [Civitai](https://civitai.com/models/58390/detail-tweaker-lora-lora)

**SDXL:**
- **Detail Tweaker XL** - Weight range: -3 to +3, recommended start: 1.5
  - Source: [Civitai](https://civitai.com/models/122359/detail-tweaker-xl)
- **Tangbohu Detail Tweaker** - Enhanced detail control
  - Source: [Civitai](https://civitai.com/models/77203/tangbohu-detail-tweaker-lora-lora)

**Pony:**
- **Pony Detail Tweaker v2** - Pony-specific detail enhancement
  - Source: [Civitai](https://civitai.com/models/383086/pony-detail-tweaker)

### NSFW-Specific Models

**Flux:**
- **NSFW FLUX LoRA** - Dedicated NSFW support for Flux architecture
  - Sources: [Civitai](https://civitai.com/models/655753/nsfw-flux-lora), [SeaArt AI](https://www.seaart.ai/models/detail/crgt3mte878c73a36ah0)
- **Jib Mix Flux** - Corrects anatomy, censorship, bokeh issues, includes nipple fix LoRA
  - Source: [Civitai](https://civitai.com/models/686814/jib-mix-flux)

**SDXL:**
- **NSFW Style Enhancer - Mature Enhancer** - Weight: 0.8-1.0, no trigger word
  - Source: [Tensor.Art](https://tensor.art/models/852280100241057007)

### Photography & Lighting

**Better Portrait Lighting** - Enhances portrait lighting quality
- Source: [Civitai](https://civitai.com/models/41809/better-portrait-lighting)

**SDXL LoRA Slider: Cinematic Lighting** - Directional cinematic lighting control
- Source: [Hugging Face](https://huggingface.co/ntc-ai/SDXL-LoRA-slider.cinematic-lighting)

---

## 2. Weight/Strength Recommendations

### General Guidelines

**Default Range:** 0.5-1.0 for most LoRAs
- Source: [Stable Diffusion Art](https://stable-diffusion-art.com/lora/)

**AUTOMATIC1111 Default:** 0.7 (considered optimal starting point)
- Source: [GitHub Discussion](https://github.com/AUTOMATIC1111/stable-diffusion-webui/discussions/15061)

**Risk Zones:**
- Weight = 1.0: Often overpowering, can "fry" images
- Weight > 1.0: High risk of artifacts and quality degradation
- Weight < 0.5: Subtle effects, useful for fine-tuning

### Model-Specific Recommendations

| Model Type | Recommended Weight | Notes |
|-----------|-------------------|-------|
| NSFW Enhancers | 0.8-1.0 | Source: [Tensor.Art](https://tensor.art/models/852280100241057007) |
| Detail LoRAs (SD 1.5) | 0.5-1.0 | Source: [Civitai](https://civitai.com/models/82098/add-more-details-detail-enhancer-tweaker-lora) |
| Detail LoRAs (SDXL) | 1.5 (start) | Adjust based on sampling steps - [Civitai](https://civitai.com/models/122359/detail-tweaker-xl) |
| Hands Fix | 0.6-0.9 | Source: [Tensor.Art](https://tensor.art/models/740591463206909856) |
| Anatomy Fix | 2.0 | For ClearHandsXL specifically - [Civitai](https://civitai.com/models/132884/clearhandsxl) |
| Style LoRAs (stacked) | 0.6-0.8 | Lower to avoid artifacts when stacking - [ComfyUI Docs](https://docs.comfy.org/tutorials/basic/multiple-loras) |
| Character LoRAs (stacked) | 0.7-0.9 | Source: [Neurocanvas](https://neurocanvas.net/blog/multi-lora-workflows-comfyui/) |

### Training vs. Inference Weights

**Training Parameters (SDXL):**
- Learning Rate: 3e-5 (0.00003) starting point
- UNet LR: 1e-4 to 4e-4 (realistic individuals)
- Text Encoder LR: 5e-5
- Network Dim: 32, Network Alpha: 16
- Formula: Effective LR = chosen_lr × (alpha/rank)
- Sources: [Civitai Training Guide](https://civitai.com/articles/21257/lora-training-parameters-guide-for-sdxl-illustrious-civitai-on-site-trainer), [Training Guide](https://www.viewcomfy.com/blog/detailed-LoRA-training-guide-for-Stable-Diffusion)

---

## 3. Stacking Combinations

### Stacking Principles

**Weight Reduction Strategy:**
When stacking multiple LoRAs, reduce each from 1.0 to 0.6-0.8 range to avoid artifacts and identity loss.
- Source: [ComfyUI Tutorial](https://docs.comfy.org/tutorials/basic/multiple-loras)

**Common Stacking Patterns:**
1. **Style + Character** - style LoRA (0.6) + character LoRA (0.7-0.9)
2. **Base + Detail** - main LoRA (0.7) + detail enhancer (0.5-0.8)
3. **Content + Fix** - NSFW LoRA (0.8) + anatomy fix (0.6-0.9)

### Advanced Composition Methods

**LoRA Merge:** Linear combination of multiple LoRAs into unified LoRA
- Source: [arXiv Paper](https://arxiv.org/html/2402.16843v1)

**LoRA Switch:** Rotate between LoRAs at each denoising step
- Source: [Multi-LoRA Research](https://arxiv.org/html/2402.16843v1)

**LoRA Composite:** Average unconditional/conditional scores from each LoRA per step
- Source: [Neurocanvas Guide](https://neurocanvas.net/blog/multi-lora-workflows-comfyui/)

### Implementation Tools

**ComfyUI:**
- Chain multiple "Load LoRA" nodes
- Use "LoRA Stacker" in Efficiency Nodes for bulk management
- Source: [ComfyUI Docs](https://docs.comfy.org/tutorials/basic/multiple-loras), [Medium Guide](https://medium.com/@promptingpixels/how-to-add-a-lora-to-your-workflow-in-comfyui-b5635cd7a8aa)

**AUTOMATIC1111:**
- Supports multiple simultaneous LoRAs
- Can combine with embeddings
- Source: [Stable Diffusion Art](https://stable-diffusion-art.com/lora/)

### Performance Considerations

- Each stacked LoRA adds memory overhead
- Too many LoRAs can slow sampling
- Risk of conflicting modifications to same base layers
- Source: [GitHub Issue](https://github.com/AUTOMATIC1111/stable-diffusion-webui/issues/9629)

---

## 4. Prompting Techniques

### Pony Diffusion Specific

**Score Tags (Quality):**
```
score_9, score_8_up, score_7_up, score_6_up
```
- Enhances overall quality (score_9 = best training images)
- Source: [Stable Diffusion Art](https://stable-diffusion-art.com/pony-diffusion-v6-xl/), [Beginner Tips](https://civitai.com/articles/4389/beginner-tips-for-pony-diffusion-xl)

**Source Tags (Style Control):**
- Positive: `source_anime` (for anime bias)
- Negative: `source_cartoon, source_furry, source_pony, sketch, painting, monochrome` (reduce western bias)
- Source: [Prompting Guide](https://civitai.com/articles/4871/pony-diffusion-v6-xl-prompting-resources-and-info)

**Rating Tags (Content):**
- `rating_safe` - SFW content
- `rating_questionable` - Suggestive
- `rating_explicit` - NSFW explicit
- Source: [Pony XL Guide](https://civitai.com/articles/6044/pony-xl-image-generation-guide-for-my-and-other-models)

**Settings:**
- Clip Last Layer: -2 (prevents distortion)
- Image Dimensions: Total 2048 pixels (e.g., 1024x1024, 832x1216)
- CFG: 7.5 typical (lower = less prompt attention)
- LoRA Weight: Start at 0.8, adjust lower if needed
- Sources: [Master Guide](https://merlio.app/blog/master-pony-diffusion-xl-guide), [AI Blog](https://iartificial.blog/en/desarrollo/pony-diffusion-v6-xl-prompting/)

### NSFW Prompt Structure

**Example Template:**
```
highres, absurdres, newest, masterpiece, best quality,
nude, breasts, seductive_smile,
luxurious detailed room, bright room, day scene,
professional lighting, white bed,
solo, bedroom, smiling, seductive, looking_at_viewer,
masterpiece, explicit, close up
```
- Source: [Hugging Face Discussion](https://huggingface.co/Phr00t/Qwen-Image-Edit-Rapid-AIO/discussions/86)

**Lighting Keywords:**
- Cinematic lighting, neon lighting, soft lighting, dramatic lighting
- Low key lighting, bright flash photography
- Warm golden hour lighting, radiant god rays
- Source: [AIarty Guide](https://www.aiarty.com/stable-diffusion-prompts/stable-diffusion-prompts-for-realistic-photos.htm)

**Photography Terms:**
- Film types: "Ilford HP5 Plus," "Lomochrome color film," "Fujicolor Pro"
- Effects: "bokeh," "dreamy haze," "technicolor," "underexposed"
- Photographers: Alessio Albi, Martin Schoeller, Miles Aldridge
- Source: [Realistic Photos Guide](https://www.aiarty.com/stable-diffusion-prompts/stable-diffusion-prompts-for-realistic-photos.htm)

### Civitai Tagging Best Practices

**Quality Over Quantity:**
- 30 well-curated images > 100 mediocre images
- Source: [Training Guide](https://civitai.com/articles/3522/valstrixs-crash-course-guide-to-lora-and-lycoris-training)

**Tag Specificity:**
- AVOID: Generic "dress," "shirt," "skirt"
- USE: "red dress," "white button-up shirt," "black pleated skirt"
- Reference Danbooru tags for consistency
- Source: [Prompt Guidance](https://civitai.com/articles/1009/prompt-guidance-tags-to-avoid-and-useful-tags-to-include)

**"Chiseling" Approach:**
- Tag everything EXCEPT intrinsic character design elements
- Allows flexibility to alter details later via prompts
- Source: [Character LoRA Guide](https://civitai.com/articles/9004/a-complete-guide-to-making-your-character-loras-on-civitai-for-beginners-added-for-illustrious)

**Tag Optimization:**
- Auto-caption, then manually optimize
- Example: "holding, weapon, holding weapon, sword, holding sword, arm up" → "holding sword in raised arm"
- Source: [Tagging Thoughts](https://civitai.com/articles/1920/some-thoughts-on-tagging-a-character-lora-by-hand)

**Negative Prompts:**
- Common: "bad anatomy," "bad hands," "disfigured hands"
- Use anatomy fix LoRAs in negative prompt space
- Add "beautiful hands," "detailed fingers" to positive
- Sources: [Common Problems](https://stable-diffusion-art.com/common-problems-in-ai-images-and-how-to-fix-them/), [Hands Fix Guide](https://www.aipromptsdirectory.com/how-to-fix-hands-in-stable-diffusion-a-step-by-step-guide/)

### Model-Specific Prompting Styles

**Three Main Styles:**
1. **Natural Language Prompting** - Sentence-based descriptions
2. **Booru Tag Prompting** - Danbooru tag format
3. **e6 Tag Prompting** - e621 tag format

Use style matching your model's "ancestry" (training data source).
- Source: [Training Guide](https://civitai.com/articles/9338/a-guide-to-lora-training-including-tools-used-and-civitai-onsite-trainer-settings)

---

## 5. Training Best Practices

### Dataset Quality

**Image Count:**
- 20-40 images optimal for character LoRAs
- More images ≠ better results (consistency matters more)
- Best if from same illustrator/TV series
- Source: [Fast Training Guide](https://civitai.com/models/351583/sdxl-pony-fast-training-guide)

**Image Selection:**
- Consistent quality critical
- Diverse poses/angles (but consistent style)
- Manual review after auto-tagging essential
- Source: [Pro Tips Cheatsheet](https://civitai.com/articles/12229/pro-tips-cheatsheet-lora-training)

### Training Parameters (SDXL)

**Target Steps:** ~3072 with 16 max epochs
- Some users report going above 3600 helps for Pony/Illustrious
- Source: [OneTrainer Discussion](https://github.com/Nerogar/OneTrainer/discussions/388)

**Min SNR Gamma:** 5 (default) or 1 for latent models
- Allows faster convergence
- Source: [Photorealistic Tips](https://civitai.com/articles/3701/sdxl-photorealistic-lora-tips-reflections-on-training-and-releasing-10-different-models)

**Batch Size:** Bigger is always better
- Source: [Training Discussion](https://github.com/Nerogar/OneTrainer/discussions/388)

**Network Settings:**
- Network Dim: 32
- Network Alpha: 16
- Effective LR = chosen_lr × (alpha/rank)
- Source: [Opinionated Guide](https://civitai.com/articles/1716/opinionated-guide-to-sdxl-lora-training)

### Flux Training Updates

Recent guides include Flux-specific parameters and recommendations.
- Source: [This is How I Train LoRAs](https://civitai.com/articles/3921/this-is-how-i-train-loras-updated-with-flux)

---

## 6. Additional Tools & Techniques

### Face/Anatomy Fixes Beyond LoRAs

**ADetailer Extension:** Automates inpainting for face fixes
- Sources: [ADetailer Guide](https://stable-diffusion-art.com/adetailer/), [Next Diffusion](https://www.nextdiffusion.ai/tutorials/fixing-faces-in-stable-diffusion-using-adetailer-extension)

**Inpainting:** Manual refinement of problem areas
- Source: [Common Problems Guide](https://stable-diffusion-art.com/common-problems-in-ai-images-and-how-to-fix-them/)

**Multiple Techniques:** Combining LoRAs + extensions + prompts yields best results
- Source: [Hands Fix Guide](https://www.aipromptsdirectory.com/how-to-fix-hands-in-stable-diffusion-a-step-by-step-guide/)

### LoRA Control Extensions

**LoRA Control (Dynamic Weights):** Adjust weights dynamically during generation
- Source: [GitHub - LoRA Control](https://github.com/cheald/sd-webui-loractl)

---

## 7. Key Takeaways for Perbot Integration

### Metadata Enhancements

1. **Add weight recommendations** to LoRA library entries (0.5-1.0 range, specific per LoRA)
2. **Tag stacking compatibility** (which LoRAs work well together)
3. **Use case categories** (anatomy fix, detail enhancement, style, NSFW-specific)
4. **Model architecture tags** (SD 1.5, SDXL, Flux, Pony)

### Prompt System Improvements

1. **Implement Pony score/source/rating tag system** for Pony models
2. **Quality tag templates** based on model type
3. **Lighting/photography keyword library** for realistic prompts
4. **Negative prompt presets** for common issues (bad anatomy, bad hands)

### Weight Management

1. **Smart defaults** based on LoRA type and stacking context
2. **Auto-reduction** when multiple LoRAs detected (0.6-0.8 range)
3. **Warning system** for weights >1.0 or risky combinations

### Training Pipeline

1. **Image count validator** (20-40 sweet spot)
2. **Tag optimization tools** (convert verbose auto-captions to concise tags)
3. **Training parameter presets** for SDXL/Flux/Pony

---

## Research Sources Summary

### Primary Communities
- [Civitai](https://civitai.com) - Largest LoRA repository and training guides
- [Stable Diffusion Art](https://stable-diffusion-art.com) - Comprehensive tutorials
- [Hugging Face](https://huggingface.co) - Model hosting and technical documentation
- r/StableDiffusion, r/sdnsfw (Reddit) - Community discussions (limited indexed results)

### Key References
- [LoRA Training Parameters Guide (SDXL/Illustrious)](https://civitai.com/articles/21257/lora-training-parameters-guide-for-sdxl-illustrious-civitai-on-site-trainer)
- [Opinionated SDXL LoRA Training Guide](https://civitai.com/articles/1716/opinionated-guide-to-sdxl-lora-training)
- [Multi-LoRA Workflows in ComfyUI](https://neurocanvas.net/blog/multi-lora-workflows-comfyui/)
- [Pony Diffusion V6 XL Complete Guide](https://stable-diffusion-art.com/pony-diffusion-v6-xl/)
- [Ultimate SD LoRA Guide](https://aituts.com/stable-diffusion-lora/)

---

**Document compiled:** January 27, 2026
**Research scope:** Reddit, Civitai, Stable Diffusion forums (2024-2026)
**Target application:** Perbot LoRA library metadata and prompting system
