#!/usr/bin/env python3
"""
Generate persona training dataset via ComfyUI API.

Creates 15 diverse images of a consistent character for LoRA training.
Trigger word: persona_test
"""

import json
import requests
import time
import uuid
import os

COMFYUI_URL = "http://100.116.109.96:8188"

# Character definition - consistent across all images
CHARACTER = """young woman with striking short platinum blonde pixie cut hair,
bright blue eyes, fair skin with subtle freckles, heart-shaped face,
small nose, full lips, slender build, height around 5'6"""

# Trigger word for training
TRIGGER_WORD = "persona_test"

# Diverse prompts with different poses, angles, compositions
PROMPTS = [
    # Face portraits (various angles)
    f"{TRIGGER_WORD}, {CHARACTER}, portrait photo, front view, looking at camera, neutral expression, studio lighting, white background",
    f"{TRIGGER_WORD}, {CHARACTER}, portrait photo, three quarter view, slight smile, soft lighting, simple background",
    f"{TRIGGER_WORD}, {CHARACTER}, portrait photo, side profile view, elegant pose, dramatic lighting",
    f"{TRIGGER_WORD}, {CHARACTER}, closeup face portrait, looking slightly up, natural lighting, outdoor background",
    f"{TRIGGER_WORD}, {CHARACTER}, headshot, tilted head, confident expression, professional photography",

    # Upper body shots (various poses)
    f"{TRIGGER_WORD}, {CHARACTER}, upper body shot, arms crossed, professional attire, office background",
    f"{TRIGGER_WORD}, {CHARACTER}, half body portrait, casual pose, wearing casual clothes, cafe background",
    f"{TRIGGER_WORD}, {CHARACTER}, upper body, sitting pose, relaxed, indoor setting",
    f"{TRIGGER_WORD}, {CHARACTER}, shoulders and face, looking over shoulder, elegant dress, evening lighting",

    # Full body (various poses and settings)
    f"{TRIGGER_WORD}, {CHARACTER}, full body shot, standing pose, modern fashion, urban background",
    f"{TRIGGER_WORD}, {CHARACTER}, full body portrait, walking pose, casual streetwear, city street",
    f"{TRIGGER_WORD}, {CHARACTER}, full body, sitting on chair, crossed legs, interior setting",

    # Different expressions/moods
    f"{TRIGGER_WORD}, {CHARACTER}, portrait, laughing genuinely, candid moment, natural light",
    f"{TRIGGER_WORD}, {CHARACTER}, portrait, thoughtful expression, looking away, soft background",
    f"{TRIGGER_WORD}, {CHARACTER}, portrait, serious expression, intense eye contact, dramatic shadows",
]

# Base workflow structure for Flux with NSFW Master LoRA
def create_workflow(prompt: str, seed: int, filename_prefix: str) -> dict:
    return {
        "1": {
            "class_type": "UNETLoader",
            "inputs": {
                "unet_name": "fluxedUpFluxNSFW_70FP16.safetensors",
                "weight_dtype": "default"
            }
        },
        "2": {
            "class_type": "DualCLIPLoader",
            "inputs": {
                "clip_name1": "clip_l.safetensors",
                "clip_name2": "t5xxl_fp16.safetensors",
                "type": "flux"
            }
        },
        "3": {
            "class_type": "LoraLoader",
            "inputs": {
                "model": ["1", 0],
                "clip": ["2", 0],
                "lora_name": "NSFW_master.safetensors",
                "strength_model": 0.6,  # Lower strength for character training
                "strength_clip": 0.6
            }
        },
        "4": {
            "class_type": "CLIPTextEncode",
            "inputs": {
                "clip": ["3", 1],
                "text": prompt
            }
        },
        "5": {
            "class_type": "CLIPTextEncode",
            "inputs": {
                "clip": ["3", 1],
                "text": "low quality, blurry, distorted, deformed, ugly, bad anatomy, bad hands, extra fingers, missing fingers, cropped, jpeg artifacts"
            }
        },
        "6": {
            "class_type": "EmptyLatentImage",
            "inputs": {
                "width": 768,  # Training-friendly resolution
                "height": 768,
                "batch_size": 1
            }
        },
        "7": {
            "class_type": "KSampler",
            "inputs": {
                "model": ["3", 0],
                "positive": ["4", 0],
                "negative": ["5", 0],
                "latent_image": ["6", 0],
                "seed": seed,
                "steps": 25,
                "cfg": 7.0,
                "sampler_name": "euler",
                "scheduler": "normal",
                "denoise": 1.0
            }
        },
        "8": {
            "class_type": "VAELoader",
            "inputs": {
                "vae_name": "flux_ae.safetensors"
            }
        },
        "9": {
            "class_type": "VAEDecode",
            "inputs": {
                "samples": ["7", 0],
                "vae": ["8", 0]
            }
        },
        "10": {
            "class_type": "SaveImage",
            "inputs": {
                "images": ["9", 0],
                "filename_prefix": filename_prefix
            }
        }
    }


def queue_prompt(workflow: dict) -> str:
    """Queue a workflow and return the prompt_id."""
    data = {"prompt": workflow, "client_id": str(uuid.uuid4())}
    response = requests.post(f"{COMFYUI_URL}/prompt", json=data)
    if response.status_code == 200:
        result = response.json()
        return result.get("prompt_id")
    else:
        print(f"Error queuing: {response.status_code} - {response.text}")
        return None


def wait_for_completion(prompt_id: str, timeout: int = 120) -> bool:
    """Wait for a prompt to complete."""
    start = time.time()
    while time.time() - start < timeout:
        response = requests.get(f"{COMFYUI_URL}/history/{prompt_id}")
        if response.status_code == 200:
            history = response.json()
            if prompt_id in history:
                return True
        time.sleep(2)
    return False


def main():
    print(f"Generating {len(PROMPTS)} training images for persona_test")
    print(f"Trigger word: {TRIGGER_WORD}")
    print("-" * 60)

    generated = []

    for i, prompt in enumerate(PROMPTS):
        seed = 42 + i * 100  # Deterministic but varied seeds
        filename_prefix = f"persona_training_{i+1:02d}"

        print(f"\n[{i+1}/{len(PROMPTS)}] Generating: {filename_prefix}")
        print(f"   Seed: {seed}")
        print(f"   Prompt preview: {prompt[:80]}...")

        workflow = create_workflow(prompt, seed, filename_prefix)
        prompt_id = queue_prompt(workflow)

        if prompt_id:
            print(f"   Queued: {prompt_id}")
            if wait_for_completion(prompt_id):
                print(f"   Done!")
                generated.append({
                    "filename": filename_prefix,
                    "prompt": prompt,
                    "seed": seed
                })
            else:
                print(f"   Timeout waiting for completion")
        else:
            print(f"   Failed to queue")

    print("\n" + "=" * 60)
    print(f"Generated {len(generated)}/{len(PROMPTS)} images")
    print(f"\nImages saved to: C:\\ComfyUI\\output\\")
    print(f"Copy to training folder: C:\\ComfyUI\\training\\personas\\test_persona\\images\\")

    # Save prompt metadata for caption creation
    with open("/tmp/persona_training_prompts.json", "w") as f:
        json.dump(generated, f, indent=2)
    print(f"\nPrompt metadata saved to: /tmp/persona_training_prompts.json")


if __name__ == "__main__":
    main()
