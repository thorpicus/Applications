#!/bin/sh
# The production image (the Dockerfile's prod-server stage) for the homelab server, which is x86-64, and the
# homelab's registry, where its compose file pulls it from (homelab/breath/docker-compose.yml):
#
#   bun run homelab:build      build it for linux/amd64 and keep it here, tagged for the registry
#   bun run homelab:push       push the image built last to the registry
#   bun run homelab:publish    both
#
#   REGISTRY=registry.example bun run homelab:publish    # another registry
#
# Built for linux/amd64 whatever this machine is (an Apple Silicon Mac builds it under emulation: slower).
# Then, on the server: docker compose pull && docker compose up -d, in homelab/breath.
set -eu

REGISTRY="${REGISTRY:-registry.amysackville.co.uk}"
IMAGE="$REGISTRY/breath-server:latest"

cd "$(dirname "$0")/.."

build() {
	echo "Building $IMAGE for linux/amd64"
	docker buildx build --platform linux/amd64 --target prod-server --tag "$IMAGE" --load .
}

push() {
	docker image inspect "$IMAGE" >/dev/null 2>&1 || {
		echo "No $IMAGE here yet: run bun run homelab:build first" >&2
		exit 1
	}
	echo "Pushing $IMAGE"
	docker push "$IMAGE"
}

case "${1:-publish}" in
build) build ;;
push) push ;;
publish) build && push ;;
*)
	echo "Usage: homelab.sh [build|push|publish]" >&2
	exit 2
	;;
esac
