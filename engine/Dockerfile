# syntax=docker/dockerfile:1
# Build from the REPO ROOT (it needs api/content and ml/out too):
#   docker build -f engine/Dockerfile -t gamepuzzle-engine .
# Same image in local dev (root docker-compose.yml) and on the engine machine.
# onnxruntime_go needs cgo + libonnxruntime.so at runtime;
# keep ORT_VERSION in line with the onnxruntime_go version in go.mod.
FROM golang:1.26-bookworm AS build
ARG ORT_VERSION=1.22.0
# TARGETARCH is set by Docker: amd64 (Intel/AMD) or arm64 (Apple Silicon, ARM servers).
ARG TARGETARCH
# microsoft/onnxruntime was removed from GitHub (Nov 2026), so release .tgz downloads 404.
# The official NuGet package still has the same Linux libraries (~120 MB, cached after first build).
RUN apt-get update && apt-get install -y --no-install-recommends unzip && rm -rf /var/lib/apt/lists/* \
    && ORT_ARCH=$([ "$TARGETARCH" = "arm64" ] && echo arm64 || echo x64) \
    && curl -fsSL -o /tmp/ort.nupkg https://api.nuget.org/v3-flatcontainer/microsoft.ml.onnxruntime/${ORT_VERSION}/microsoft.ml.onnxruntime.${ORT_VERSION}.nupkg \
    && mkdir -p /opt/onnxruntime/lib \
    && unzip -j /tmp/ort.nupkg "runtimes/linux-${ORT_ARCH}/native/*" -d /opt/onnxruntime/lib \
    && rm /tmp/ort.nupkg
WORKDIR /src
COPY engine/go.mod engine/go.sum* ./
RUN --mount=type=cache,target=/go/pkg/mod go mod download
COPY engine/ ./
RUN --mount=type=cache,target=/go/pkg/mod --mount=type=cache,target=/root/.cache/go-build \
    CGO_ENABLED=1 go build -o /out/engine ./cmd/engine

FROM debian:bookworm-slim
# Layers ordered from rarely to often changed, so a code change only replaces the last one.
COPY --from=build /opt/onnxruntime/lib/ /usr/local/lib/
RUN ldconfig
ENV MODEL_PATH=/app/models/model.onnx \
    CONTENT_PATH=/app/content/words.json \
    ENGINE_ADDR=:8180
EXPOSE 8180
ENTRYPOINT ["engine"]
# Model + content come straight from where they're made — no copy step.
# ml/out may only hold .gitkeep for now; the engine reports the model as missing.
COPY ml/out/ /app/models/
COPY api/content/words.json /app/content/words.json
COPY --from=build /out/engine /usr/local/bin/engine
