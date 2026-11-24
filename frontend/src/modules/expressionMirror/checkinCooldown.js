const STORAGE_KEY = "nexser-expression-checkin";
const DEFAULT_COOLDOWN_HOURS = 12;

export function getCooldownHours(config = {}) {
  return Number(config.cooldownHours ?? DEFAULT_COOLDOWN_HOURS);
}

export function getLastCheckIn() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.timestamp !== "string") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function recordCompletedCheckIn(metadata = {}) {
  const record = {
    timestamp: new Date().toISOString(),
    expression: metadata.expression || null,
    confidence: metadata.confidence ?? null,
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Storage unavailable; cooldown cannot be guaranteed.
  }
  return record;
}

export function clearCheckIn() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export function getCooldownState(config = {}) {
  const last = getLastCheckIn();
  if (!last) {
    return { active: false, lastCheckIn: null, nextAvailableAt: null };
  }

  const cooldownMs = getCooldownHours(config) * 60 * 60 * 1000;
  const lastTime = new Date(last.timestamp).getTime();
  if (Number.isNaN(lastTime)) {
    return { active: false, lastCheckIn: null, nextAvailableAt: null };
  }

  const nextAvailableAt = new Date(lastTime + cooldownMs);
  const active = Date.now() < nextAvailableAt.getTime();

  return {
    active,
    lastCheckIn: last.timestamp,
    nextAvailableAt: nextAvailableAt.toISOString(),
    expression: last.expression,
    confidence: last.confidence,
  };
}
