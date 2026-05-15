#!/bin/bash
# runner.sh — Detect Premiere Pro version, execute ExtendScript, return result
# Usage: runner.sh [--background] <script.jsx> [args-json]
#
# Flags:
#   --background  Skip ppro.activate() (no focus-steal) and poll for result file
#
# - Detects installed Premiere Pro versions in /Applications
# - If multiple found and no cached choice, prints them and exits with code 2
# - Writes args JSON to /tmp/ppro-assistant-args.json if provided
# - Executes the .jsx via JXA osascript with error capture
# - Reads result from /tmp/ppro-assistant-result.json
# - Logs all executions to ~/.ppro-assistant-log
# - Prints result to stdout

set -euo pipefail

CONFIG_FILE="$HOME/.ppro-assistant-config"
ARGS_FILE="/tmp/ppro-assistant-args.json"
RESULT_FILE="/tmp/ppro-assistant-result.json"
ERROR_FILE="/tmp/ppro-assistant-error.txt"
LOG_FILE="$HOME/.ppro-assistant-log"
OSASCRIPT_TIMEOUT=60
BACKGROUND_POLL_TIMEOUT=15

# --- Parse flags ---

BACKGROUND=false
if [[ "${1:-}" == "--background" ]]; then
    BACKGROUND=true
    shift
fi

SCRIPT_PATH="$1"
ARGS_JSON="${2:-}"

# --- Logging ---

log() {
    local timestamp
    timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    echo "[$timestamp] $*" >> "$LOG_FILE"
}

# Resolve absolute path for the script
if [[ ! "$SCRIPT_PATH" = /* ]]; then
    SCRIPT_PATH="$(cd "$(dirname "$SCRIPT_PATH")" && pwd)/$(basename "$SCRIPT_PATH")"
fi

log "RUN: $SCRIPT_PATH"
[[ -n "$ARGS_JSON" ]] && log "ARGS: $ARGS_JSON"

# --- Premiere Pro Version Detection ---

get_cached_version() {
    if [[ -f "$CONFIG_FILE" ]]; then
        cat "$CONFIG_FILE"
    fi
}

set_cached_version() {
    echo "$1" > "$CONFIG_FILE"
}

detect_ppro_versions() {
    local versions=()
    for dir in /Applications/Adobe\ Premiere\ Pro*/; do
        if [[ -d "$dir" ]]; then
            local name
            name=$(basename "$dir")
            versions+=("$name")
        fi
    done
    echo "${versions[@]}"
}

PPRO_APP=$(get_cached_version)

if [[ -z "$PPRO_APP" ]]; then
    IFS=' ' read -ra VERSIONS <<< "$(detect_ppro_versions)"

    if [[ ${#VERSIONS[@]} -eq 0 ]]; then
        log "ERROR: No Premiere Pro installation found"
        echo '{"error": "No Adobe Premiere Pro installation found in /Applications"}' >&2
        exit 1
    elif [[ ${#VERSIONS[@]} -eq 1 ]]; then
        PPRO_APP="${VERSIONS[0]}"
        set_cached_version "$PPRO_APP"
        log "AUTO-DETECTED: $PPRO_APP"
    else
        log "MULTIPLE PPRO VERSIONS: ${VERSIONS[*]}"
        echo "Multiple Premiere Pro versions found:"
        for i in "${!VERSIONS[@]}"; do
            echo "  $((i+1)). ${VERSIONS[$i]}"
        done
        echo ""
        echo "Set your preferred version by running:"
        echo "  echo 'Adobe Premiere Pro 2025' > ~/.ppro-assistant-config"
        exit 2
    fi
fi

log "PPRO_APP: $PPRO_APP"

# --- Write args ---

if [[ -n "$ARGS_JSON" ]]; then
    echo "$ARGS_JSON" > "$ARGS_FILE"
else
    echo '{}' > "$ARGS_FILE"
fi

# --- Clean previous result and error ---

rm -f "$RESULT_FILE"
rm -f "$ERROR_FILE"

# --- Execute via JXA with error capture ---

if [[ "$BACKGROUND" == true ]]; then
    log "MODE: background (no activate)"
    JXA_SCRIPT="
        var ppro = Application(\"$PPRO_APP\");
        try {
            ppro.doscriptfile(\"$SCRIPT_PATH\");
        } catch(e) {
            var app = Application.currentApplication();
            app.includeStandardAdditions = true;
            app.doShellScript('echo ' + JSON.stringify(String(e)) + ' > /tmp/ppro-assistant-error.txt');
        }
    "
else
    JXA_SCRIPT="
        var ppro = Application(\"$PPRO_APP\");
        ppro.activate();
        try {
            ppro.doscriptfile(\"$SCRIPT_PATH\");
        } catch(e) {
            var app = Application.currentApplication();
            app.includeStandardAdditions = true;
            app.doShellScript('echo ' + JSON.stringify(String(e)) + ' > /tmp/ppro-assistant-error.txt');
        }
    "
fi

# Run osascript with a timeout watchdog
osascript -l JavaScript -e "$JXA_SCRIPT" > /tmp/ppro-jxa-out.txt 2>&1 &
JXA_PID=$!
( sleep "$OSASCRIPT_TIMEOUT" && kill "$JXA_PID" 2>/dev/null ) &
WATCHDOG_PID=$!
wait "$JXA_PID" 2>/dev/null
EXIT_CODE=$?
kill "$WATCHDOG_PID" 2>/dev/null
wait "$WATCHDOG_PID" 2>/dev/null
JXA_OUTPUT=$(cat /tmp/ppro-jxa-out.txt)
rm -f /tmp/ppro-jxa-out.txt

if [[ $EXIT_CODE -eq 137 || $EXIT_CODE -eq 143 ]]; then
    log "ERROR: osascript timed out after ${OSASCRIPT_TIMEOUT}s"
    echo "{\"error\": \"Script timed out after ${OSASCRIPT_TIMEOUT} seconds\", \"script\": \"$SCRIPT_PATH\"}"
    exit 1
fi

# --- Poll for result in background mode ---

if [[ "$BACKGROUND" == true && ! -f "$RESULT_FILE" && ! -f "$ERROR_FILE" ]]; then
    ELAPSED=0
    while [[ $ELAPSED -lt $BACKGROUND_POLL_TIMEOUT ]]; do
        sleep 1
        ELAPSED=$((ELAPSED + 1))
        if [[ -f "$RESULT_FILE" || -f "$ERROR_FILE" ]]; then
            break
        fi
    done
    if [[ ! -f "$RESULT_FILE" && ! -f "$ERROR_FILE" ]]; then
        log "ERROR: background poll timed out after ${BACKGROUND_POLL_TIMEOUT}s"
        echo "{\"error\": \"Background poll timed out after ${BACKGROUND_POLL_TIMEOUT} seconds — result file not produced\", \"script\": \"$SCRIPT_PATH\"}"
        exit 1
    fi
fi

# --- Read result ---

if [[ -f "$RESULT_FILE" ]]; then
    RESULT=$(cat "$RESULT_FILE")
    log "RESULT: $RESULT"
    echo "$RESULT"
elif [[ -f "$ERROR_FILE" ]]; then
    ERROR_MSG=$(cat "$ERROR_FILE")
    log "EXTENDSCRIPT ERROR: $ERROR_MSG"
    echo "{\"error\": \"ExtendScript error\", \"detail\": $ERROR_MSG, \"script\": \"$SCRIPT_PATH\"}"
elif [[ -n "$JXA_OUTPUT" ]]; then
    log "JXA ERROR: $JXA_OUTPUT"
    ESCAPED=$(echo "$JXA_OUTPUT" | sed 's/\\/\\\\/g; s/"/\\"/g; s/\t/\\t/g' | tr '\n' ' ')
    echo "{\"error\": \"JXA execution error\", \"detail\": \"$ESCAPED\", \"script\": \"$SCRIPT_PATH\"}"
else
    log "ERROR: No result file produced, no error captured"
    echo "{\"error\": \"Script did not produce a result file and no error was captured. Check if Premiere Pro has scripting enabled.\", \"script\": \"$SCRIPT_PATH\"}"
fi
