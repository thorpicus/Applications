#!/bin/sh
# Runs a security scanner over the project. The root package.json's
# check:security and check:secrets scripts call this:
#
#   scripts/scan.sh <semgrep|gitleaks> [args...]
#
# Uses the tool on PATH when it is installed (brew install semgrep gitleaks),
# and otherwise its official image at the version pinned below, so a checkout
# needs nothing beyond Docker.
#
# In Docker, node_modules is masked with an empty volume, and .env files with an
# empty file each: neither tool needs them, and semgrep walks the whole mounted
# tree before applying its ignores.
set -eu

SEMGREP_IMAGE="semgrep/semgrep:1.185.0"
GITLEAKS_IMAGE="ghcr.io/gitleaks/gitleaks:v8.30.1"

usage() {
	sed -n '5p' "$0" | sed 's/^# *//' >&2
	exit 2
}

[ $# -ge 1 ] || usage
tool="$1"
shift

ROOT="$(cd -P "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

case "$tool" in
semgrep) image="$SEMGREP_IMAGE" ;;
gitleaks) image="$GITLEAKS_IMAGE" ;;
*) usage ;;
esac

# Plain output where colour is turned off (bun run verify).
# Semgrep honours NO_COLOR itself; gitleaks only takes the flag.
if [ "$tool" = gitleaks ] && [ -n "${NO_COLOR:-}" ]; then
	set -- "$@" --no-color
fi

if command -v "$tool" >/dev/null 2>&1; then
	exec "$tool" "$@"
fi

if ! command -v docker >/dev/null 2>&1; then
	echo "scan.sh: $tool is not installed and Docker is not available." >&2
	echo "Install $tool (brew install $tool) or Docker, then rerun." >&2
	exit 1
fi

# Run as the invoking user, with a writable HOME for the tools' settings and
# caches. --network none for gitleaks: it needs nothing from outside. Semgrep
# fetches its rule packs (p/typescript, ...), so it keeps the network; its
# metrics are off (--metrics=off in package.json).
network=""
[ "$tool" = gitleaks ] && network="--network none"

# One --volume per private file, covering it with /dev/null (read as empty).
private_files() {
	find . \( -path ./node_modules -o -path ./.git -o -name node_modules \) -prune -o \
		-type f \( -name '.env' -o -name '.env.*' \) ! -name '.env.example' -print
}
# A name with a space, comma or colon can't be given to --volume: stop rather than show it to the container
if private_files | grep -q '[[:space:],:]'; then
	echo "scan.sh: a .env file has a space, comma or colon in its name, so it can't be hidden from" >&2
	echo "the scanner's container. Rename or move it:" >&2
	private_files | grep '[[:space:],:]' >&2
	exit 1
fi
masks=""
for f in $(private_files); do
	masks="$masks --volume /dev/null:/src/${f#./}:ro"
done

# shellcheck disable=SC2086 # word splitting of $network and $masks is intended
exec docker run --rm \
	--user "$(id -u):$(id -g)" \
	--env HOME=/tmp \
	--volume "$ROOT:/src:ro" \
	--volume /src/node_modules \
	$masks \
	$network \
	--workdir /src \
	--entrypoint "$tool" \
	"$image" "$@"
