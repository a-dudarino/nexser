export const EXPRESSION_CATEGORIES = [
  "happy",
  "sad",
  "angry",
  "fear",
  "disgust",
  "surprise",
  "neutral",
];

export function createExpressionEngine(config = {}) {
  const settings = {
    confidenceThreshold: config.confidenceThreshold ?? 0.65,
    smoothingWindow: config.smoothingWindow ?? 5,
    modelConfigured: config.modelConfigured ?? false,
    ...config,
  };

  const history = [];

  function smooth(prediction) {
    history.push(prediction);
    if (history.length > settings.smoothingWindow) {
      history.shift();
    }

    const counts = new Map();
    for (const item of history) {
      counts.set(item.expression, (counts.get(item.expression) || 0) + 1);
    }

    let best = prediction;
    let bestCount = 0;
    for (const [expression, count] of counts.entries()) {
      if (count > bestCount) {
        best = { ...prediction, expression };
        bestCount = count;
      }
    }
    return best;
  }

  async function analyzeFrame() {
    if (!settings.modelConfigured) {
      return {
        expression: null,
        confidence: null,
        timestamp: new Date().toISOString(),
        status: "model_not_configured",
        uncertain: true,
      };
    }

    // A real model adapter will be connected here. No prediction is fabricated.
    return {
      expression: null,
      confidence: null,
      timestamp: new Date().toISOString(),
      status: "model_not_configured",
      uncertain: true,
    };
  }

  function reset() {
    history.length = 0;
  }

  return {
    analyzeFrame,
    smooth,
    reset,
    settings,
    categories: EXPRESSION_CATEGORIES,
  };
}
