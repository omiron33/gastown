#!/bin/bash
# Fleet Daemon Manager for macOS
# Manages the fleet-scheduler as a persistent launchd service

set -e

PLIST_NAME="com.cipherphall.fleet-scheduler"
PLIST_PATH="$HOME/Library/LaunchAgents/${PLIST_NAME}.plist"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_DIR="$(dirname "$SCRIPT_DIR")"
LOG_FILE="/tmp/fleet-scheduler.log"
ERR_FILE="/tmp/fleet-scheduler.err"

# Detect node/npx path
NPX_PATH=$(which npx 2>/dev/null || echo "/opt/homebrew/bin/npx")

usage() {
    echo "Fleet Daemon Manager"
    echo ""
    echo "Usage: $0 <command> [options]"
    echo ""
    echo "Commands:"
    echo "  install [--parallel N]   Install and start the fleet daemon (default: 3 parallel)"
    echo "  uninstall                Stop and remove the fleet daemon"
    echo "  start                    Start the fleet daemon"
    echo "  stop                     Stop the fleet daemon"
    echo "  restart                  Restart the fleet daemon"
    echo "  status                   Show daemon status"
    echo "  logs                     Tail the daemon logs"
    echo "  kick                     Run one scheduler tick immediately"
    echo ""
    echo "Examples:"
    echo "  $0 install --parallel 3  # Install with 3 parallel convoys"
    echo "  $0 status                # Check if running"
    echo "  $0 logs                  # Watch logs"
}

create_plist() {
    local max_parallel="${1:-3}"
    local interval="${2:-60}"

    cat > "$PLIST_PATH" << EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>${PLIST_NAME}</string>

    <key>ProgramArguments</key>
    <array>
        <string>${NPX_PATH}</string>
        <string>ts-node</string>
        <string>${REPO_DIR}/scripts/fleet-scheduler.ts</string>
        <string>--max-parallel</string>
        <string>${max_parallel}</string>
        <string>--interval</string>
        <string>${interval}</string>
    </array>

    <key>WorkingDirectory</key>
    <string>${REPO_DIR}</string>

    <key>EnvironmentVariables</key>
    <dict>
        <key>PATH</key>
        <string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin</string>
        <key>HOME</key>
        <string>${HOME}</string>
    </dict>

    <key>KeepAlive</key>
    <true/>

    <key>RunAtLoad</key>
    <true/>

    <key>StandardOutPath</key>
    <string>${LOG_FILE}</string>

    <key>StandardErrorPath</key>
    <string>${ERR_FILE}</string>

    <key>ThrottleInterval</key>
    <integer>30</integer>
</dict>
</plist>
EOF
    echo "Created plist at: $PLIST_PATH"
}

cmd_install() {
    local max_parallel=3

    # Parse options
    while [[ $# -gt 0 ]]; do
        case "$1" in
            --parallel|-p)
                max_parallel="$2"
                shift 2
                ;;
            *)
                shift
                ;;
        esac
    done

    echo "Installing fleet daemon..."
    echo "  Max parallel: $max_parallel"
    echo "  Repo: $REPO_DIR"
    echo "  NPX: $NPX_PATH"

    # Stop if running
    launchctl unload "$PLIST_PATH" 2>/dev/null || true

    # Create plist
    create_plist "$max_parallel"

    # Load service
    launchctl load "$PLIST_PATH"

    echo ""
    echo "Fleet daemon installed and started!"
    echo "  Logs: tail -f $LOG_FILE"
    echo "  Stop: $0 stop"
    echo "  Status: $0 status"
}

cmd_uninstall() {
    echo "Uninstalling fleet daemon..."

    launchctl unload "$PLIST_PATH" 2>/dev/null || true
    rm -f "$PLIST_PATH"

    echo "Fleet daemon uninstalled."
}

cmd_start() {
    if [[ ! -f "$PLIST_PATH" ]]; then
        echo "Fleet daemon not installed. Run: $0 install"
        exit 1
    fi

    launchctl load "$PLIST_PATH"
    echo "Fleet daemon started."
}

cmd_stop() {
    launchctl unload "$PLIST_PATH" 2>/dev/null || true
    echo "Fleet daemon stopped."
}

cmd_restart() {
    cmd_stop
    sleep 1
    cmd_start
}

cmd_status() {
    echo "Fleet Daemon Status"
    echo "==================="

    if launchctl list | grep -q "$PLIST_NAME"; then
        echo "Status: RUNNING"
        launchctl list | grep "$PLIST_NAME"
    else
        echo "Status: STOPPED"
    fi

    echo ""
    echo "Plist: $PLIST_PATH"
    [[ -f "$PLIST_PATH" ]] && echo "  (exists)" || echo "  (not installed)"

    echo ""
    echo "Recent log:"
    tail -5 "$LOG_FILE" 2>/dev/null || echo "  (no logs yet)"
}

cmd_logs() {
    if [[ ! -f "$LOG_FILE" ]]; then
        echo "No logs yet. Is the daemon running?"
        exit 1
    fi

    echo "Tailing $LOG_FILE (Ctrl+C to stop)..."
    tail -f "$LOG_FILE"
}

cmd_kick() {
    echo "Running one scheduler tick..."
    cd "$REPO_DIR"
    npx ts-node scripts/fleet-scheduler.ts --once --max-parallel 3
}

# Main
case "${1:-}" in
    install)
        shift
        cmd_install "$@"
        ;;
    uninstall)
        cmd_uninstall
        ;;
    start)
        cmd_start
        ;;
    stop)
        cmd_stop
        ;;
    restart)
        cmd_restart
        ;;
    status)
        cmd_status
        ;;
    logs)
        cmd_logs
        ;;
    kick)
        cmd_kick
        ;;
    *)
        usage
        exit 1
        ;;
esac
