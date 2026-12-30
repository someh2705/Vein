#!/usr/bin/env bash
set -euo pipefail

# Reproducible incremental build & smart test-skipping benchmark for Vein.
# Runs entirely inside isolated temporary directories (workspace copy,
# XDG_CACHE_HOME, and --db store) so the repo working tree and user caches
# under ~/.cache/blood are never modified or cleared.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

if command -v blood >/dev/null 2>&1; then
    BLOOD_BIN="$(command -v blood)"
elif [[ -x "${HOME}/.local/blood/blood" ]]; then
    BLOOD_BIN="${HOME}/.local/blood/blood"
else
    echo "error: blood compiler not found on PATH or at \$HOME/.local/blood/blood" >&2
    exit 1
fi

WORK_ROOT="$(mktemp -d -t vein-bench-XXXXXX)"
cleanup() {
    rm -rf "${WORK_ROOT}"
}
trap cleanup EXIT INT TERM

WS_COPY="${WORK_ROOT}/workspace"
CACHE_DIR="${WORK_ROOT}/xdg-cache"
DB_DIR="${WORK_ROOT}/blood-db"
LOG_DIR="${WORK_ROOT}/logs"
mkdir -p "${WS_COPY}" "${CACHE_DIR}" "${DB_DIR}" "${LOG_DIR}"

# Copy workspace source without git metadata or build/cache artifacts.
tar -C "${REPO_ROOT}" \
    --exclude='.git' \
    --exclude='.cache' \
    --exclude='.blood' \
    --exclude='blood-out' \
    --exclude='target' \
    --exclude='build' \
    --exclude='out' \
    --exclude='dist' \
    -cf - . | tar -C "${WS_COPY}" -xf -

TARGET_FILE="${WS_COPY}/pkg/vein_math/vec.blood"
if [[ ! -f "${TARGET_FILE}" ]]; then
    echo "error: expected target file not found: ${TARGET_FILE}" >&2
    exit 1
fi

now_ms() {
    if command -v python3 >/dev/null 2>&1; then
        python3 -c 'import time; print(time.perf_counter_ns() // 1_000_000)'
    else
        echo "$(( $(date +%s%N) / 1000000 ))"
    fi
}

fmt_ms() {
    local ms="$1"
    if command -v python3 >/dev/null 2>&1; then
        python3 -c "ms = int('${ms}'); print(f'{ms / 1000:.3f}s ({ms} ms)')"
    else
        echo "${ms} ms"
    fi
}

# Applies a harmless 1-line body edit inside leaf function `Vec4.truncate`.
apply_one_line_edit() {
    local tag="$1"
    local src="${TARGET_FILE}"
    local tmp="${WORK_ROOT}/vec.blood.tmp"
    python3 - "${src}" "${tmp}" "${tag}" <<'PY'
import sys

src, dst, tag = sys.argv[1], sys.argv[2], sys.argv[3]
with open(src, "r", encoding="utf-8") as f:
    text = f.read()

marker = "pub fn Vec4.truncate(v: Vec4) -> Vec3 {\n"
if marker not in text:
    sys.stderr.write("error: could not find Vec4.truncate in pkg/vein_math/vec.blood\n")
    sys.exit(1)

prefix, rest = text.split(marker, 1)
body_lines = rest.splitlines(keepends=True)
# Strip any previous benchmark tag line so repeated edits stay strictly 1-line.
body_lines = [ln for ln in body_lines if "_bench_inc_tag" not in ln]
new_rest = f"    let _bench_inc_tag: i32 = {tag}\n" + "".join(body_lines)
with open(dst, "w", encoding="utf-8") as f:
    f.write(prefix + marker + new_rest)
PY
    mv "${tmp}" "${src}"
}

parse_test_counts() {
    local log_file="$1"
    python3 - "${log_file}" <<'PY'
import re, sys

with open(sys.argv[1], "r", encoding="utf-8", errors="replace") as f:
    text = f.read()

matches = re.findall(
    r"ok\s+listed=(\d+)\s+picked=(\d+)\s+executed=(\d+)\s+passed=(\d+)\s+failed=(\d+)\s+skipped=(\d+)\s+refused=(\d+)(?:\s+cached=(\d+))?",
    text,
)
if not matches:
    print("unknown")
    sys.exit(0)

listed, picked, executed, passed, failed, skipped, refused, cached = matches[-1]
cached = cached or "0"
print(f"passed={passed}/{picked} (executed={executed}, cached={cached}, skipped={skipped})")
PY
}

run_timed() {
    local label="$1"
    local log_file="$2"
    shift 2

    local t0 t1 elapsed
    t0="$(now_ms)"
    if ! (cd "${WS_COPY}" && XDG_CACHE_HOME="${CACHE_DIR}" "$@" >"${log_file}" 2>&1); then
        echo "error: step '${label}' failed. Last 40 lines of log:" >&2
        tail -n 40 "${log_file}" >&2
        exit 1
    fi
    t1="$(now_ms)"
    elapsed="$(( t1 - t0 ))"
    echo "${elapsed}"
}

BLOOD_VERSION="$("${BLOOD_BIN}" --version | head -n 1)"
CPU_INFO="$(uname -m)"
if [[ -r /proc/cpuinfo ]]; then
    MODEL_NAME="$(grep -m1 'model name' /proc/cpuinfo | cut -d: -f2- | xargs || true)"
    if [[ -n "${MODEL_NAME}" ]]; then
        CPU_INFO="${MODEL_NAME} (${CPU_INFO})"
    fi
fi

echo "Running Vein incremental benchmark in isolated temp workspace..."
echo "  Toolchain : ${BLOOD_VERSION}"
echo "  Host      : $(uname -s) / ${CPU_INFO}"
echo "  Target    : pkg/vein_math/vec.blood (Vec4.truncate)"
echo

# 1. Cold blood check (empty XDG_CACHE_HOME and empty --db).
COLD_CHECK_MS="$(run_timed "cold check" "${LOG_DIR}/cold_check.log" \
    "${BLOOD_BIN}" check --no-color --db "${DB_DIR}")"

# 2. Warm 1-line edit incremental blood check (reuses warm cache & --db).
apply_one_line_edit 1
WARM_CHECK_MS="$(run_timed "incremental check" "${LOG_DIR}/warm_check.log" \
    "${BLOOD_BIN}" check --no-color --db "${DB_DIR}")"

# 3. Full blood test (initial verdict-cache run on workspace).
FULL_TEST_MS="$(run_timed "full test" "${LOG_DIR}/full_test.log" \
    "${BLOOD_BIN}" test --no-color --db "${DB_DIR}")"
FULL_TEST_SUMMARY="$(parse_test_counts "${LOG_DIR}/full_test.log")"

# 4. Warm 1-line edit incremental blood test (smart test skipping).
apply_one_line_edit 2
WARM_TEST_MS="$(run_timed "incremental test" "${LOG_DIR}/warm_test.log" \
    "${BLOOD_BIN}" test --no-color --db "${DB_DIR}")"
WARM_TEST_SUMMARY="$(parse_test_counts "${LOG_DIR}/warm_test.log")"

COLD_CHECK_FMT="$(fmt_ms "${COLD_CHECK_MS}")"
WARM_CHECK_FMT="$(fmt_ms "${WARM_CHECK_MS}")"
FULL_TEST_FMT="$(fmt_ms "${FULL_TEST_MS}")"
WARM_TEST_FMT="$(fmt_ms "${WARM_TEST_MS}")"

echo "Plain Text Summary"
echo "================================================================================"
printf "%-38s | %-18s | %s\n" "Scenario" "Wall Time" "Notes"
echo "--------------------------------------------------------------------------------"
printf "%-38s | %-18s | %s\n" "Cold blood check" "${COLD_CHECK_FMT}" "Clean XDG_CACHE_HOME & --db"
printf "%-38s | %-18s | %s\n" "1-line edit incremental blood check" "${WARM_CHECK_FMT}" "1-line edit in Vec4.truncate"
printf "%-38s | %-18s | %s\n" "Full blood test" "${FULL_TEST_FMT}" "${FULL_TEST_SUMMARY}"
printf "%-38s | %-18s | %s\n" "1-line edit incremental blood test" "${WARM_TEST_FMT}" "${WARM_TEST_SUMMARY}"
echo "================================================================================"
echo
echo "Markdown Table (ready for README.md)"
echo
cat <<EOF
| Scenario | Command | Time | Notes |
|---|---|---|---|
| Cold \`blood check\` | \`blood check\` | ${COLD_CHECK_FMT} | Clean isolated cache & store |
| 1-line edit incremental \`blood check\` | \`blood check\` | ${WARM_CHECK_FMT} | After 1-line body edit in \`Vec4.truncate\` |
| Full \`blood test\` | \`blood test\` | ${FULL_TEST_FMT} | ${FULL_TEST_SUMMARY} |
| 1-line edit incremental \`blood test\` | \`blood test\` | ${WARM_TEST_FMT} | ${WARM_TEST_SUMMARY} |

_Measured with \`scripts/bench_incremental.sh\` on ${BLOOD_VERSION} (${CPU_INFO})._
EOF
