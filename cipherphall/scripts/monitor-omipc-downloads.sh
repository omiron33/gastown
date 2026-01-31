#!/bin/bash
# Monitor LoRA downloads on omipc
# Run with: ./scripts/monitor-omipc-downloads.sh
# Or background: ./scripts/monitor-omipc-downloads.sh &

OMIPC="sjfis@100.116.109.96"
LORA_DIR="C:\\ComfyUI\\models\\loras"
DOWNLOAD_DIR="C:\\Users\\sjfis\\Downloads"
INCOMPLETE_DIR="$DOWNLOAD_DIR\\incomplete"
COMPLETE_DIR="$DOWNLOAD_DIR\\complete"

check_status() {
    echo "=== LoRA Download Monitor ($(date '+%H:%M:%S')) ==="

    # Check incomplete downloads
    echo -e "\n[INCOMPLETE]"
    ssh $OMIPC "powershell -c \"Get-ChildItem '$INCOMPLETE_DIR' -ErrorAction SilentlyContinue | Select-Object Name,@{N='MB';E={[math]::Round(\$_.Length/1MB,1)}},LastWriteTime | Format-Table -AutoSize\"" 2>/dev/null

    # Check complete folder (waiting to move)
    echo -e "\n[COMPLETE - PENDING MOVE]"
    ssh $OMIPC "powershell -c \"Get-ChildItem '$COMPLETE_DIR' -Filter '*.safetensors' -ErrorAction SilentlyContinue | Select-Object Name,@{N='MB';E={[math]::Round(\$_.Length/1MB,1)}},LastWriteTime | Format-Table -AutoSize\"" 2>/dev/null

    # Recent LoRAs in ComfyUI (last 5)
    echo -e "\n[RECENT LORAS IN COMFYUI]"
    ssh $OMIPC "powershell -c \"Get-ChildItem '$LORA_DIR\\*.safetensors' | Sort-Object LastWriteTime -Descending | Select-Object -First 5 Name,@{N='MB';E={[math]::Round(\$_.Length/1MB,1)}},LastWriteTime | Format-Table -AutoSize\"" 2>/dev/null

    # Total count
    TOTAL=$(ssh $OMIPC "powershell -c \"(Get-ChildItem '$LORA_DIR\\*.safetensors').Count\"" 2>/dev/null)
    echo -e "\n[TOTAL LORAS: $TOTAL]"

    # Active download processes
    echo -e "\n[ACTIVE DOWNLOAD PROCESSES]"
    ssh $OMIPC "powershell -c \"Get-Process | Where-Object {\$_.ProcessName -match 'aria|curl|wget|chrome|edge|firefox'} | Select-Object ProcessName,@{N='CPU%';E={\$_.CPU}},@{N='Mem(MB)';E={[math]::Round(\$_.WorkingSet64/1MB)}} | Format-Table -AutoSize\"" 2>/dev/null

    echo -e "\n=========================================\n"
}

move_completed() {
    echo "[MOVING COMPLETED LORAS TO COMFYUI]"
    ssh $OMIPC "powershell -c \"
        \$files = Get-ChildItem '$COMPLETE_DIR' -Filter '*.safetensors' -ErrorAction SilentlyContinue
        foreach (\$f in \$files) {
            Move-Item \$f.FullName '$LORA_DIR\\' -Force
            Write-Host 'Moved:' \$f.Name
        }
    \"" 2>/dev/null
}

# Main loop
INTERVAL=${1:-60}  # Default 60 seconds between checks

echo "Starting LoRA download monitor (interval: ${INTERVAL}s)"
echo "Press Ctrl+C to stop"

while true; do
    check_status
    move_completed
    sleep $INTERVAL
done
