export const EXPRESSION_MIRROR_CONFIG = {
  enabledByDefault: false,
  recognitionConfigured: false,
  cooldownHours: 12,
  cameraConstraints: {
    video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
    audio: false,
  },
  statusLabels: {
    disabled: "Disabled",
    cameraStarting: "Starting camera",
    cameraReady: "Camera ready",
    recognitionUnavailable: "Recognition not configured",
    stopped: "Camera stopped",
  },
};
