#!/usr/bin/env python3
"""
Cipherphall Image Generation Client
Submits image generation jobs to ComfyUI running on the PC.

Usage:
  python image_gen.py --prompt "chibi cyberpunk character" --output output.png
  python image_gen.py --prompt-file standee_prompt.txt --output standee.png
"""

import argparse
import json
import time
import urllib.request
import urllib.parse
import uuid
import sys
from pathlib import Path

# ComfyUI server (PC via Tailscale)
COMFYUI_HOST = "100.116.109.96"
COMFYUI_PORT = 8188

# FLUX.1 schnell workflow for image generation
FLUX_WORKFLOW = {
    "3": {
        "class_type": "KSampler",
        "inputs": {
            "cfg": 1.0,
            "denoise": 1.0,
            "latent_image": ["5", 0],
            "model": ["4", 0],
            "negative": ["7", 0],
            "positive": ["6", 0],
            "sampler_name": "euler",
            "scheduler": "simple",
            "seed": 0,  # Will be randomized
            "steps": 4
        }
    },
    "4": {
        "class_type": "CheckpointLoaderSimple",
        "inputs": {
            "ckpt_name": "flux1-schnell.safetensors"
        }
    },
    "5": {
        "class_type": "EmptyLatentImage",
        "inputs": {
            "batch_size": 1,
            "height": 1024,
            "width": 1024
        }
    },
    "6": {
        "class_type": "CLIPTextEncode",
        "inputs": {
            "clip": ["4", 1],
            "text": ""  # Positive prompt
        }
    },
    "7": {
        "class_type": "CLIPTextEncode",
        "inputs": {
            "clip": ["4", 1],
            "text": ""  # Negative prompt
        }
    },
    "8": {
        "class_type": "VAEDecode",
        "inputs": {
            "samples": ["3", 0],
            "vae": ["4", 2]
        }
    },
    "9": {
        "class_type": "SaveImage",
        "inputs": {
            "filename_prefix": "cipherphall",
            "images": ["8", 0]
        }
    }
}

# SDXL workflow (alternative, faster for some use cases)
SDXL_WORKFLOW = {
    "3": {
        "class_type": "KSampler",
        "inputs": {
            "cfg": 7.5,
            "denoise": 1.0,
            "latent_image": ["5", 0],
            "model": ["4", 0],
            "negative": ["7", 0],
            "positive": ["6", 0],
            "sampler_name": "euler_ancestral",
            "scheduler": "normal",
            "seed": 0,
            "steps": 25
        }
    },
    "4": {
        "class_type": "CheckpointLoaderSimple",
        "inputs": {
            "ckpt_name": "sd_xl_base_1.0.safetensors"
        }
    },
    "5": {
        "class_type": "EmptyLatentImage",
        "inputs": {
            "batch_size": 1,
            "height": 1024,
            "width": 1024
        }
    },
    "6": {
        "class_type": "CLIPTextEncode",
        "inputs": {
            "clip": ["4", 1],
            "text": ""
        }
    },
    "7": {
        "class_type": "CLIPTextEncode",
        "inputs": {
            "clip": ["4", 1],
            "text": "blurry, low quality, watermark, text, logo"
        }
    },
    "8": {
        "class_type": "VAEDecode",
        "inputs": {
            "samples": ["3", 0],
            "vae": ["4", 2]
        }
    },
    "9": {
        "class_type": "SaveImage",
        "inputs": {
            "filename_prefix": "cipherphall",
            "images": ["8", 0]
        }
    }
}


def queue_prompt(prompt_workflow: dict, host: str = COMFYUI_HOST, port: int = COMFYUI_PORT) -> str:
    """Queue a prompt to ComfyUI and return the prompt ID."""
    url = f"http://{host}:{port}/prompt"

    data = json.dumps({"prompt": prompt_workflow}).encode('utf-8')
    req = urllib.request.Request(url, data=data, headers={'Content-Type': 'application/json'})

    try:
        with urllib.request.urlopen(req, timeout=30) as response:
            result = json.loads(response.read().decode('utf-8'))
            return result.get('prompt_id')
    except Exception as e:
        print(f"Error queuing prompt: {e}")
        return None


def get_history(prompt_id: str, host: str = COMFYUI_HOST, port: int = COMFYUI_PORT) -> dict:
    """Get the history/status of a prompt."""
    url = f"http://{host}:{port}/history/{prompt_id}"

    try:
        with urllib.request.urlopen(url, timeout=30) as response:
            return json.loads(response.read().decode('utf-8'))
    except:
        return {}


def get_image(filename: str, subfolder: str, folder_type: str, host: str = COMFYUI_HOST, port: int = COMFYUI_PORT) -> bytes:
    """Download a generated image from ComfyUI."""
    params = urllib.parse.urlencode({
        'filename': filename,
        'subfolder': subfolder,
        'type': folder_type
    })
    url = f"http://{host}:{port}/view?{params}"

    with urllib.request.urlopen(url, timeout=60) as response:
        return response.read()


def wait_for_completion(prompt_id: str, timeout: int = 300) -> dict:
    """Wait for a prompt to complete and return the output info."""
    start = time.time()

    while time.time() - start < timeout:
        history = get_history(prompt_id)

        if prompt_id in history:
            prompt_history = history[prompt_id]
            if 'outputs' in prompt_history:
                return prompt_history['outputs']

        time.sleep(1)
        sys.stdout.write('.')
        sys.stdout.flush()

    print("\nTimeout waiting for generation")
    return None


def generate_image(
    prompt: str,
    output_path: str,
    width: int = 1024,
    height: int = 1024,
    negative_prompt: str = "",
    model: str = "flux",
    seed: int = None
) -> bool:
    """Generate an image using ComfyUI."""

    # Select workflow
    workflow = FLUX_WORKFLOW.copy() if model == "flux" else SDXL_WORKFLOW.copy()
    workflow = json.loads(json.dumps(workflow))  # Deep copy

    # Set parameters
    workflow["5"]["inputs"]["width"] = width
    workflow["5"]["inputs"]["height"] = height
    workflow["6"]["inputs"]["text"] = prompt
    workflow["7"]["inputs"]["text"] = negative_prompt
    workflow["3"]["inputs"]["seed"] = seed if seed else int(time.time() * 1000) % (2**32)

    # Set output filename
    output_name = Path(output_path).stem
    workflow["9"]["inputs"]["filename_prefix"] = output_name

    print(f"Generating image with {model.upper()}...")
    print(f"  Prompt: {prompt[:100]}{'...' if len(prompt) > 100 else ''}")
    print(f"  Size: {width}x{height}")
    print(f"  Seed: {workflow['3']['inputs']['seed']}")

    # Queue the prompt
    prompt_id = queue_prompt(workflow)
    if not prompt_id:
        print("Failed to queue prompt")
        return False

    print(f"  Queued: {prompt_id}")
    print("  Generating", end="")

    # Wait for completion
    outputs = wait_for_completion(prompt_id)
    print()

    if not outputs:
        return False

    # Find and download the image
    for node_id, node_output in outputs.items():
        if 'images' in node_output:
            for image_info in node_output['images']:
                filename = image_info['filename']
                subfolder = image_info.get('subfolder', '')
                folder_type = image_info.get('type', 'output')

                print(f"  Downloading: {filename}")
                image_data = get_image(filename, subfolder, folder_type)

                # Save locally
                output_file = Path(output_path)
                output_file.parent.mkdir(parents=True, exist_ok=True)
                output_file.write_bytes(image_data)

                print(f"  Saved: {output_path}")
                return True

    print("No image found in outputs")
    return False


def test_connection():
    """Test connection to ComfyUI."""
    url = f"http://{COMFYUI_HOST}:{COMFYUI_PORT}/system_stats"

    try:
        with urllib.request.urlopen(url, timeout=10) as response:
            stats = json.loads(response.read().decode('utf-8'))
            print("ComfyUI Connection: OK")
            if 'devices' in stats and stats['devices']:
                device = stats['devices'][0]
                vram_gb = device.get('vram_total', 0) / (1024**3)
                print(f"  GPU: {device.get('name', 'Unknown')}")
                print(f"  VRAM: {vram_gb:.1f} GB")
            return True
    except Exception as e:
        print(f"ComfyUI Connection: FAILED - {e}")
        print(f"  Make sure ComfyUI is running on {COMFYUI_HOST}:{COMFYUI_PORT}")
        return False


def main():
    parser = argparse.ArgumentParser(description="Generate images with ComfyUI")
    parser.add_argument("--prompt", "-p", help="Text prompt for image generation")
    parser.add_argument("--prompt-file", "-f", help="File containing the prompt")
    parser.add_argument("--output", "-o", default="output.png", help="Output file path")
    parser.add_argument("--width", "-W", type=int, default=1024, help="Image width")
    parser.add_argument("--height", "-H", type=int, default=1024, help="Image height")
    parser.add_argument("--negative", "-n", default="", help="Negative prompt")
    parser.add_argument("--model", "-m", choices=["flux", "sdxl"], default="flux", help="Model to use")
    parser.add_argument("--seed", "-s", type=int, help="Random seed")
    parser.add_argument("--test", action="store_true", help="Test connection only")
    parser.add_argument("--host", default=COMFYUI_HOST, help="ComfyUI host")
    parser.add_argument("--port", type=int, default=COMFYUI_PORT, help="ComfyUI port")

    args = parser.parse_args()

    # Override host/port if provided
    global COMFYUI_HOST, COMFYUI_PORT
    COMFYUI_HOST = args.host
    COMFYUI_PORT = args.port

    if args.test:
        test_connection()
        return

    # Get prompt
    prompt = args.prompt
    if args.prompt_file:
        prompt = Path(args.prompt_file).read_text().strip()

    if not prompt:
        print("Error: --prompt or --prompt-file required")
        parser.print_help()
        return

    # Test connection first
    if not test_connection():
        return

    # Generate
    success = generate_image(
        prompt=prompt,
        output_path=args.output,
        width=args.width,
        height=args.height,
        negative_prompt=args.negative,
        model=args.model,
        seed=args.seed
    )

    if success:
        print("\nImage generation complete!")
    else:
        print("\nImage generation failed")
        sys.exit(1)


if __name__ == "__main__":
    main()
