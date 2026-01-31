#!/bin/bash
# Generate persona training dataset via ComfyUI API
# Creates 15 diverse images of a consistent character for LoRA training
# Trigger word: persona_test

COMFYUI_URL="http://100.116.109.96:8188"

# Character definition
CHARACTER="young woman with striking short platinum blonde pixie cut hair, bright blue eyes, fair skin with subtle freckles, heart-shaped face, small nose, full lips, slender build"
TRIGGER="persona_test"

# Prompts array with different poses/angles
declare -a PROMPTS=(
    # Face portraits
    "$TRIGGER, $CHARACTER, portrait photo, front view, looking at camera, neutral expression, studio lighting, white background"
    "$TRIGGER, $CHARACTER, portrait photo, three quarter view, slight smile, soft lighting, simple background"
    "$TRIGGER, $CHARACTER, portrait photo, side profile view, elegant pose, dramatic lighting"
    "$TRIGGER, $CHARACTER, closeup face portrait, looking slightly up, natural lighting, outdoor background"
    "$TRIGGER, $CHARACTER, headshot, tilted head, confident expression, professional photography"
    # Upper body
    "$TRIGGER, $CHARACTER, upper body shot, arms crossed, professional attire, office background"
    "$TRIGGER, $CHARACTER, half body portrait, casual pose, wearing casual clothes, cafe background"
    "$TRIGGER, $CHARACTER, upper body, sitting pose, relaxed, indoor setting"
    "$TRIGGER, $CHARACTER, shoulders and face, looking over shoulder, elegant dress, evening lighting"
    # Full body
    "$TRIGGER, $CHARACTER, full body shot, standing pose, modern fashion, urban background"
    "$TRIGGER, $CHARACTER, full body portrait, walking pose, casual streetwear, city street"
    "$TRIGGER, $CHARACTER, full body, sitting on chair, crossed legs, interior setting"
    # Expressions
    "$TRIGGER, $CHARACTER, portrait, laughing genuinely, candid moment, natural light"
    "$TRIGGER, $CHARACTER, portrait, thoughtful expression, looking away, soft background"
    "$TRIGGER, $CHARACTER, portrait, serious expression, intense eye contact, dramatic shadows"
)

NEGATIVE="low quality, blurry, distorted, deformed, ugly, bad anatomy, bad hands, extra fingers, missing fingers, cropped, jpeg artifacts"

# Function to queue a prompt
queue_prompt() {
    local prompt="$1"
    local seed="$2"
    local filename="$3"

    # Escape the prompt for JSON
    local escaped_prompt=$(echo "$prompt" | sed 's/"/\\"/g')
    local escaped_negative=$(echo "$NEGATIVE" | sed 's/"/\\"/g')

    # Build API workflow JSON
    local workflow=$(cat <<EOF
{
    "prompt": {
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
                "strength_model": 0.5,
                "strength_clip": 0.5
            }
        },
        "4": {
            "class_type": "CLIPTextEncode",
            "inputs": {
                "clip": ["3", 1],
                "text": "$escaped_prompt"
            }
        },
        "5": {
            "class_type": "CLIPTextEncode",
            "inputs": {
                "clip": ["3", 1],
                "text": "$escaped_negative"
            }
        },
        "6": {
            "class_type": "EmptyLatentImage",
            "inputs": {
                "width": 768,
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
                "seed": $seed,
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
                "filename_prefix": "$filename"
            }
        }
    }
}
EOF
)

    # Queue and get prompt_id
    local response=$(curl -s -X POST "$COMFYUI_URL/prompt" \
        -H "Content-Type: application/json" \
        -d "$workflow")

    echo "$response" | grep -o '"prompt_id": "[^"]*"' | cut -d'"' -f4
}

# Wait for prompt completion
wait_for_prompt() {
    local prompt_id="$1"
    local timeout=120
    local elapsed=0

    while [ $elapsed -lt $timeout ]; do
        local history=$(curl -s "$COMFYUI_URL/history/$prompt_id")
        if echo "$history" | grep -q "$prompt_id"; then
            return 0
        fi
        sleep 3
        elapsed=$((elapsed + 3))
    done
    return 1
}

echo "========================================"
echo "Generating Persona Training Dataset"
echo "Trigger word: persona_test"
echo "Images: ${#PROMPTS[@]}"
echo "========================================"

mkdir -p /tmp/persona_captions

for i in "${!PROMPTS[@]}"; do
    idx=$((i + 1))
    seed=$((42 + i * 100))
    filename="persona_training_$(printf '%02d' $idx)"

    echo ""
    echo "[$idx/${#PROMPTS[@]}] Generating $filename (seed: $seed)"

    prompt_id=$(queue_prompt "${PROMPTS[$i]}" $seed "$filename")

    if [ -n "$prompt_id" ]; then
        echo "   Queued: $prompt_id"

        if wait_for_prompt "$prompt_id"; then
            echo "   Done!"
            # Save caption for this image
            echo "${PROMPTS[$i]}" > "/tmp/persona_captions/${filename}.txt"
        else
            echo "   Timeout!"
        fi
    else
        echo "   Failed to queue"
    fi
done

echo ""
echo "========================================"
echo "Generation complete!"
echo "Images in: C:\\ComfyUI\\output\\"
echo "Captions in: /tmp/persona_captions/"
echo "========================================"
