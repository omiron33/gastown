#!/usr/bin/env python3
"""
Standalone LoRA downloader for omipc - runs independently of perbot.
Deploy to omipc and run with: python omipc-lora-downloader.py

State persists to lora_download_state.json so it survives restarts.
"""

import json
import os
import sys
import time
import requests
from pathlib import Path
from datetime import datetime

# Config
LORA_DIR = Path(r"C:\ComfyUI\models\loras")
STATE_FILE = Path(r"C:\Users\sjfis\lora_download_state.json")
CATALOG_FILE = Path(r"C:\Users\sjfis\civitai-catalog.json")
CIVITAI_API = "https://civitai.com/api/v1"
CHECK_INTERVAL = 5  # seconds between progress checks
RETRY_DELAY = 30    # seconds before retrying failed download

def load_state():
    if STATE_FILE.exists():
        return json.loads(STATE_FILE.read_text())
    return {"downloaded": [], "failed": {}, "in_progress": None}

def save_state(state):
    STATE_FILE.write_text(json.dumps(state, indent=2))

def load_catalog():
    if not CATALOG_FILE.exists():
        print(f"ERROR: Catalog not found at {CATALOG_FILE}")
        print("Copy civitai-catalog.json from perbot/loras/ to omipc")
        sys.exit(1)
    return json.loads(CATALOG_FILE.read_text())

def parse_civitai_url(url):
    """Extract model ID and version ID from Civitai URL."""
    # https://civitai.com/models/123456/name?modelVersionId=789012
    # or https://civitai.com/models/123456?modelVersionId=789012
    import re

    model_match = re.search(r'/models/(\d+)', url)
    version_match = re.search(r'modelVersionId=(\d+)', url)

    model_id = model_match.group(1) if model_match else None
    version_id = version_match.group(1) if version_match else None

    return model_id, version_id

def get_download_info(model_id, version_id=None):
    """Get download URL and metadata from Civitai API."""
    try:
        if version_id:
            url = f"{CIVITAI_API}/model-versions/{version_id}"
        else:
            url = f"{CIVITAI_API}/models/{model_id}"

        resp = requests.get(url, timeout=30)
        if resp.status_code == 404:
            return None, "404 Not Found"
        resp.raise_for_status()

        data = resp.json()

        if version_id:
            version = data
        else:
            versions = data.get("modelVersions", [])
            if not versions:
                return None, "No versions found"
            version = versions[0]

        files = version.get("files", [])
        if not files:
            return None, "No files found"

        # Find safetensors file
        lora_file = None
        for f in files:
            if f.get("name", "").endswith(".safetensors"):
                lora_file = f
                break

        if not lora_file:
            lora_file = files[0]

        return {
            "url": lora_file.get("downloadUrl"),
            "filename": lora_file.get("name"),
            "size": lora_file.get("sizeKB", 0) * 1024,
            "model_name": data.get("name") if not version_id else version.get("model", {}).get("name", "Unknown"),
        }, None

    except Exception as e:
        return None, str(e)

def download_file(url, dest_path, name=""):
    """Download file with progress tracking."""
    try:
        resp = requests.get(url, stream=True, timeout=300)
        resp.raise_for_status()

        total = int(resp.headers.get('content-length', 0))
        downloaded = 0
        start_time = time.time()

        with open(dest_path, 'wb') as f:
            for chunk in resp.iter_content(chunk_size=8192):
                if chunk:
                    f.write(chunk)
                    downloaded += len(chunk)

                    # Progress update every 5%
                    if total > 0:
                        pct = (downloaded / total) * 100
                        elapsed = time.time() - start_time
                        speed = downloaded / elapsed / 1024 / 1024 if elapsed > 0 else 0
                        eta = (total - downloaded) / (downloaded / elapsed) if downloaded > 0 else 0

                        print(f"\r  {name}: {pct:.1f}% ({downloaded/1024/1024:.1f}MB / {total/1024/1024:.1f}MB) - {speed:.1f}MB/s - ETA: {eta:.0f}s", end="", flush=True)

        print()  # newline after progress
        return True, None

    except Exception as e:
        return False, str(e)

def main():
    print("=" * 60)
    print("LoRA Downloader for omipc (standalone)")
    print("=" * 60)

    # Load state and catalog
    state = load_state()
    catalog = load_catalog()

    print(f"Catalog: {len(catalog)} LoRAs")
    print(f"Already downloaded: {len(state['downloaded'])}")
    print(f"Failed: {len(state['failed'])}")
    print(f"Destination: {LORA_DIR}")
    print("-" * 60)

    # Process each LoRA
    for item in catalog:
        name = item.get("name", "Unknown")
        url = item.get("url", "")

        # Skip if already downloaded
        if name in state["downloaded"]:
            continue

        # Skip if failed too many times (3 retries)
        fail_info = state["failed"].get(name, {})
        if fail_info.get("attempts", 0) >= 3:
            continue

        print(f"\n[{len(state['downloaded'])+1}/{len(catalog)}] {name}")

        # Parse URL
        model_id, version_id = parse_civitai_url(url)
        if not model_id:
            print(f"  ERROR: Could not parse URL: {url}")
            state["failed"][name] = {"error": "Invalid URL", "attempts": 99}
            save_state(state)
            continue

        # Get download info
        print(f"  Fetching metadata...")
        info, error = get_download_info(model_id, version_id)
        if error:
            print(f"  ERROR: {error}")
            state["failed"][name] = {
                "error": error,
                "attempts": fail_info.get("attempts", 0) + 1,
                "last_attempt": datetime.now().isoformat()
            }
            save_state(state)
            time.sleep(2)  # Rate limit
            continue

        # Download
        filename = info["filename"]
        dest_path = LORA_DIR / filename

        if dest_path.exists():
            print(f"  Already exists: {filename}")
            state["downloaded"].append(name)
            save_state(state)
            continue

        print(f"  Downloading: {filename} ({info['size']/1024/1024:.1f}MB)")
        state["in_progress"] = name
        save_state(state)

        success, error = download_file(info["url"], dest_path, name)

        if success:
            print(f"  SUCCESS: {filename}")
            state["downloaded"].append(name)
            state["in_progress"] = None
            if name in state["failed"]:
                del state["failed"][name]
        else:
            print(f"  FAILED: {error}")
            state["failed"][name] = {
                "error": error,
                "attempts": fail_info.get("attempts", 0) + 1,
                "last_attempt": datetime.now().isoformat()
            }
            state["in_progress"] = None
            # Clean up partial file
            if dest_path.exists():
                dest_path.unlink()

        save_state(state)
        time.sleep(1)  # Rate limit between downloads

    # Summary
    print("\n" + "=" * 60)
    print("COMPLETE")
    print(f"  Downloaded: {len(state['downloaded'])}/{len(catalog)}")
    print(f"  Failed: {len([f for f in state['failed'].values() if f.get('attempts', 0) >= 3])}")
    print("=" * 60)

if __name__ == "__main__":
    main()
