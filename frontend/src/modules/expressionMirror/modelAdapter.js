export const MODEL_INPUT_SIZE = 48;

export async function loadExpressionModel(modelUrl = "/models/fer/model.json") {
  try {
    const response = await fetch(modelUrl, { method: "GET" });
    if (!response.ok) return null;
    return { modelUrl, loaded: true };
  } catch {
    return null;
  }
}

export async function predictWithModel() {
  // No trained model is currently available. This adapter intentionally returns null
  // instead of fabricating a prediction.
  return null;
}
