#!/bin/bash
# Cipherphall Render Factory - Job Submission CLI
# Usage: ./submit.sh <command> [options]

set -e

# Configuration - UPDATE THESE after PC setup
PC_HOST="${RENDER_PC_HOST:-your-pc-hostname}"
PC_USER="${RENDER_PC_USER:-YourWindowsUsername}"
PC_DIR="${RENDER_PC_DIR:-/cygdrive/c/cipherphall}"  # Cygwin-style path for rsync
LOCAL_PROJECT_DIR="${LOCAL_PROJECT_DIR:-$(dirname "$0")/..}"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[OK]${NC} $1"; }
log_warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

# Generate job ID
generate_job_id() {
    echo "job_$(date +%Y%m%d_%H%M%S)_$$"
}

# SSH to PC
ssh_pc() {
    ssh "${PC_USER}@${PC_HOST}" "$@"
}

# Sync project files to PC
sync_to_pc() {
    local project="$1"
    log_info "Syncing project '$project' to PC..."

    rsync -avz --progress --delete \
        --exclude '*.blend1' \
        --exclude '*.blend2' \
        --exclude '__pycache__' \
        --exclude '.git' \
        "${LOCAL_PROJECT_DIR}/projects/${project}/" \
        "${PC_USER}@${PC_HOST}:${PC_DIR}/projects/${project}/"

    log_success "Sync complete"
}

# Sync outputs back from PC
sync_from_pc() {
    local project="$1"
    log_info "Syncing outputs from PC..."

    rsync -avz --progress \
        "${PC_USER}@${PC_HOST}:${PC_DIR}/projects/${project}/output/" \
        "${LOCAL_PROJECT_DIR}/projects/${project}/output/"

    log_success "Outputs synced"
}

# Submit a job
submit_job() {
    local job_json="$1"
    local job_id=$(generate_job_id)
    local job_file="${job_id}.json"

    log_info "Submitting job: $job_id"

    # Add metadata to job
    local full_job=$(echo "$job_json" | jq ". + {
        \"job_id\": \"$job_id\",
        \"submitted_at\": \"$(date -u +%Y-%m-%dT%H:%M:%SZ)\",
        \"submitted_by\": \"$(whoami)@$(hostname)\"
    }")

    # Write job file to PC
    echo "$full_job" | ssh_pc "cat > '${PC_DIR}/jobs/pending/${job_file}'"

    log_success "Job submitted: $job_id"
    echo ""
    echo "Monitor with: $0 status $job_id"
    echo "View logs:    $0 logs $job_id"
}

# Check job status
check_status() {
    local job_id="$1"

    if [ -z "$job_id" ]; then
        # List all jobs
        log_info "Job status on PC:"
        echo ""
        echo "PENDING:"
        ssh_pc "ls -1 '${PC_DIR}/jobs/pending/' 2>/dev/null" | sed 's/^/  /' || echo "  (none)"
        echo ""
        echo "RUNNING:"
        ssh_pc "ls -1 '${PC_DIR}/jobs/running/' 2>/dev/null" | sed 's/^/  /' || echo "  (none)"
        echo ""
        echo "DONE (recent):"
        ssh_pc "ls -1t '${PC_DIR}/jobs/done/' 2>/dev/null | head -5" | sed 's/^/  /' || echo "  (none)"
        echo ""
        echo "FAILED (recent):"
        ssh_pc "ls -1t '${PC_DIR}/jobs/failed/' 2>/dev/null | head -5" | sed 's/^/  /' || echo "  (none)"
    else
        # Check specific job
        for dir in pending running done failed; do
            if ssh_pc "test -f '${PC_DIR}/jobs/${dir}/${job_id}.json'"; then
                log_info "Job $job_id: ${dir^^}"
                ssh_pc "cat '${PC_DIR}/jobs/${dir}/${job_id}.json'" | jq .
                return 0
            fi
        done
        log_error "Job not found: $job_id"
        return 1
    fi
}

# View job logs
view_logs() {
    local job_id="$1"
    local follow="$2"

    if [ -z "$job_id" ]; then
        log_error "Usage: $0 logs <job_id> [--follow]"
        return 1
    fi

    if [ "$follow" = "--follow" ] || [ "$follow" = "-f" ]; then
        log_info "Following logs for $job_id (Ctrl+C to stop)..."
        ssh_pc "tail -f '${PC_DIR}/logs/${job_id}.log'"
    else
        ssh_pc "cat '${PC_DIR}/logs/${job_id}.log' 2>/dev/null" || log_warn "No logs found for $job_id"
    fi
}

# Test PC connection
test_connection() {
    log_info "Testing connection to PC..."

    if ssh_pc "echo 'SSH OK'"; then
        log_success "SSH connection working"
    else
        log_error "SSH connection failed"
        return 1
    fi

    log_info "Checking Blender..."
    if ssh_pc "blender --version"; then
        log_success "Blender available"
    else
        log_error "Blender not found on PC"
        return 1
    fi

    log_info "Checking worker..."
    if ssh_pc "test -f '${PC_DIR}/scripts/worker.py'"; then
        log_success "Worker script found"
    else
        log_warn "Worker script not found - run setup first"
    fi
}

# Quick render command
quick_render() {
    local blend_file="$1"
    local frame="${2:-1}"

    if [ -z "$blend_file" ]; then
        log_error "Usage: $0 render <blend_file> [frame]"
        return 1
    fi

    local job_json=$(cat <<EOF
{
    "type": "render",
    "blend": "$blend_file",
    "engine": "CYCLES",
    "frame_start": $frame,
    "frame_end": $frame
}
EOF
)
    submit_job "$job_json"
}

# Quick GLB export
quick_export() {
    local blend_file="$1"
    local output="${2:-}"

    if [ -z "$blend_file" ]; then
        log_error "Usage: $0 export <blend_file> [output_path]"
        return 1
    fi

    local job_json
    if [ -n "$output" ]; then
        job_json=$(cat <<EOF
{
    "type": "export_glb",
    "blend": "$blend_file",
    "output": "$output"
}
EOF
)
    else
        job_json=$(cat <<EOF
{
    "type": "export_glb",
    "blend": "$blend_file"
}
EOF
)
    fi

    submit_job "$job_json"
}

# FBX to GLB conversion
convert_fbx() {
    local fbx_file="$1"
    local output="${2:-}"

    if [ -z "$fbx_file" ]; then
        log_error "Usage: $0 fbx2glb <fbx_file> [output_path]"
        return 1
    fi

    local job_json
    if [ -n "$output" ]; then
        job_json=$(cat <<EOF
{
    "type": "fbx_to_glb",
    "fbx": "$fbx_file",
    "output": "$output"
}
EOF
)
    else
        job_json=$(cat <<EOF
{
    "type": "fbx_to_glb",
    "fbx": "$fbx_file"
}
EOF
)
    fi

    submit_job "$job_json"
}

# Bake textures
quick_bake() {
    local blend_file="$1"
    local bake_type="${2:-AO}"
    local resolution="${3:-1024}"

    if [ -z "$blend_file" ]; then
        log_error "Usage: $0 bake <blend_file> [type=AO] [resolution=1024]"
        echo "  Types: AO, NORMAL, ROUGHNESS, DIFFUSE, GLOSSY, EMIT"
        return 1
    fi

    local job_json=$(cat <<EOF
{
    "type": "bake",
    "blend": "$blend_file",
    "bake_type": "$bake_type",
    "resolution": $resolution
}
EOF
)
    submit_job "$job_json"
}

# Print usage
usage() {
    echo "Cipherphall Render Factory - Job Submission CLI"
    echo ""
    echo "Usage: $0 <command> [options]"
    echo ""
    echo "Commands:"
    echo "  test                    Test connection to render PC"
    echo "  status [job_id]         Check job status (all jobs if no ID)"
    echo "  logs <job_id> [-f]      View job logs (-f to follow)"
    echo "  sync <project>          Sync project files to PC"
    echo "  pull <project>          Pull outputs from PC"
    echo ""
    echo "Quick Jobs:"
    echo "  render <blend> [frame]              Render a frame with Cycles"
    echo "  export <blend> [output]             Export GLB from blend file"
    echo "  fbx2glb <fbx> [output]              Convert FBX to GLB"
    echo "  bake <blend> [type] [resolution]    Bake textures"
    echo ""
    echo "Custom Job:"
    echo "  submit '<json>'         Submit custom job JSON"
    echo ""
    echo "Environment Variables:"
    echo "  RENDER_PC_HOST          PC hostname (Tailscale or LAN)"
    echo "  RENDER_PC_USER          Windows username"
    echo "  RENDER_PC_DIR           Project directory on PC"
    echo ""
    echo "Examples:"
    echo "  $0 test"
    echo "  $0 render scenes/hero.blend 1"
    echo "  $0 export scenes/prop.blend //output/prop.glb"
    echo "  $0 status"
    echo "  $0 logs job_20260117_123456 -f"
}

# Main dispatch
case "${1:-}" in
    test)
        test_connection
        ;;
    status)
        check_status "$2"
        ;;
    logs)
        view_logs "$2" "$3"
        ;;
    sync)
        sync_to_pc "$2"
        ;;
    pull)
        sync_from_pc "$2"
        ;;
    render)
        quick_render "$2" "$3"
        ;;
    export)
        quick_export "$2" "$3"
        ;;
    fbx2glb)
        convert_fbx "$2" "$3"
        ;;
    bake)
        quick_bake "$2" "$3" "$4"
        ;;
    submit)
        submit_job "$2"
        ;;
    help|--help|-h|"")
        usage
        ;;
    *)
        log_error "Unknown command: $1"
        usage
        exit 1
        ;;
esac
