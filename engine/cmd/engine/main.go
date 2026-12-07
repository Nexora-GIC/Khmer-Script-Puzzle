// Command engine runs the game engine HTTP server.
// It is stateless: every request carries the child's state in and gets the new state back.
package main

import (
	"log"
	"net/http"
	"os"

	"example.com/engine/internal/api"
	"example.com/engine/internal/auth"
	"example.com/engine/internal/content"
	"example.com/engine/internal/contract"
)

// engineVersion is returned on every response and stored on each attempt by the api,
// so trial data can prove the rules did not change mid-trial.
const engineVersion = "0.0.0-dev"

func main() {
	addr := getenv("ENGINE_ADDR", ":8180")
	key := os.Getenv("ENGINE_KEY")
	if key == "" {
		log.Fatal("ENGINE_KEY is required")
	}

	// Content and model are loaded once, here, before serving.
	// Bad words.json → the engine refuses to start and lists every problem.
	contentPath := getenv("CONTENT_PATH", "../api/content/words.json")
	words, err := content.Load(contentPath)
	if err != nil {
		log.Fatalf("content: %v", err)
	}
	log.Printf("content %s: %d words (%s)", words.Version, len(words.Words), contentPath)

	// TODO: load the model (MODEL_PATH). Until a model exists the engine still starts
	// and reports modelVersion "missing".
	modelPath := getenv("MODEL_PATH", "../ml/out/model.onnx")
	modelVersion := "missing"
	if _, err := os.Stat(modelPath); err == nil {
		modelVersion = "found (not loaded yet)"
	}
	log.Printf("model %s (%s)", modelVersion, modelPath)

	server := &api.Server{
		Content: words,
		Versions: contract.Versions{
			EngineVersion:  engineVersion,
			ContentVersion: words.Version,
			ModelVersion:   modelVersion,
		},
	}
	// All routes come from api/engine.yaml (internal/api/gen.go).
	handler := auth.Bearer(key, api.Handler(server), "/healthz")
	log.Printf("engine %s listening on %s", engineVersion, addr)
	log.Fatal(http.ListenAndServe(addr, handler))
}

func getenv(k, def string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return def
}
