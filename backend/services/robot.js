import crypto from "node:crypto";

const ALLOWED_COMMANDS = new Set(["neutral", "happy", "thinking", "studying", "break"]);
const COMMAND_TTL_MS = 60 * 1000;
const ONLINE_WINDOW_MS = 30 * 1000;

const devices = new Map();
const commands = new Map();

function now() {
  return Date.now();
}

function generateSecret() {
  return crypto.randomBytes(32).toString("hex");
}

function safeCompare(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  if (left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

export function registerDevice(deviceId) {
  if (typeof deviceId !== "string" || deviceId.trim().length === 0 || deviceId.length > 64) {
    throw new Error("invalid_device_id");
  }

  const id = deviceId.trim();
  const secret = generateSecret();
  devices.set(id, {
    deviceId: id,
    secret,
    lastSeen: null,
    registeredAt: now(),
  });
  return { deviceId: id, deviceSecret: secret };
}

export function authenticateDevice(deviceId, secret) {
  const device = devices.get(deviceId);
  if (!device) return false;
  return safeCompare(device.secret, secret);
}

export function heartbeat(deviceId, secret) {
  if (!authenticateDevice(deviceId, secret)) return false;
  const device = devices.get(deviceId);
  device.lastSeen = now();
  return true;
}

export function getDeviceStatus(deviceId) {
  const device = devices.get(deviceId);
  if (!device) return null;
  const online = device.lastSeen != null && now() - device.lastSeen <= ONLINE_WINDOW_MS;
  return {
    deviceId,
    online,
    lastSeen: device.lastSeen ? new Date(device.lastSeen).toISOString() : null,
  };
}

export function createCommand(deviceId, command) {
  const device = devices.get(deviceId);
  if (!device) throw new Error("device_not_found");
  if (!ALLOWED_COMMANDS.has(command)) throw new Error("invalid_command");

  const id = crypto.randomUUID();
  const createdAt = now();
  const expiresAt = createdAt + COMMAND_TTL_MS;
  const record = {
    id,
    deviceId,
    command,
    createdAt,
    expiresAt,
    status: "pending",
  };
  commands.set(id, record);
  return {
    commandId: id,
    command,
    expiresAt: new Date(expiresAt).toISOString(),
  };
}

export function getPendingCommands(deviceId, secret) {
  if (!authenticateDevice(deviceId, secret)) return null;

  const currentTime = now();
  const pending = [];

  for (const record of commands.values()) {
    if (record.deviceId !== deviceId) continue;
    if (record.status !== "pending") continue;
    if (currentTime > record.expiresAt) {
      record.status = "expired";
      continue;
    }
    record.status = "delivered";
    pending.push({
      commandId: record.id,
      command: record.command,
      expiresAt: new Date(record.expiresAt).toISOString(),
    });
  }

  return pending;
}

export function acknowledgeCommand(commandId, deviceId, secret) {
  const record = commands.get(commandId);
  if (!record || record.deviceId !== deviceId) return false;
  if (!authenticateDevice(deviceId, secret)) return false;
  if (record.status === "executed") return true;
  if (record.status !== "delivered") return false;
  if (Date.now() > record.expiresAt) {
    record.status = "expired";
    return false;
  }
  record.status = "executed";
  return true;
}
