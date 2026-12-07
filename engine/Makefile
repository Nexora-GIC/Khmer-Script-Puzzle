.RECIPEPREFIX = >
.PHONY: gen test build run image

gen:
> go run github.com/oapi-codegen/oapi-codegen/v2/cmd/oapi-codegen@v2.5.0 -config api/oapi-codegen.yaml api/engine.yaml

test:
> go test ./...

build:
> go build -o bin/engine ./cmd/engine

run:
> ENGINE_KEY=dev-key go run ./cmd/engine

# Production image (built from the repo root so it can include words.json + the model).
image:
> docker build -f Dockerfile -t gamepuzzle-engine ..
