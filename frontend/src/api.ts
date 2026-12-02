import type { Device, DeviceFilters, NewDevice } from "./types";

function isDevice(value: unknown): value is Device {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const record = value as Record<string, unknown>;
  return (
    typeof record.device_id === "string" &&
    typeof record.name === "string" &&
    typeof record.device_type === "string" &&
    typeof record.ip_address === "string" &&
    typeof record.status === "string"
  );
}

async function errorMessage(response: Response): Promise<string> {
  const payload: unknown = await response.json().catch(() => null);
  if (
    typeof payload === "object" &&
    payload !== null &&
    "detail" in payload &&
    typeof payload.detail === "string"
  ) {
    return payload.detail;
  }
  return `Request failed (HTTP ${response.status}).`;
}

export async function fetchDevices(
  filters: DeviceFilters = {},
  signal?: AbortSignal,
): Promise<Device[]> {
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set("search", filters.search.trim());
  if (filters.status) params.set("status", filters.status);
  if (filters.device_type) params.set("device_type", filters.device_type);

  const query = params.size > 0 ? `?${params.toString()}` : "";
  const response = await fetch(`/devices${query}`, { signal });
  if (!response.ok) {
    throw new Error(await errorMessage(response));
  }

  const payload: unknown = await response.json();
  if (!Array.isArray(payload) || !payload.every(isDevice)) {
    throw new Error("The devices API returned data in an unexpected format.");
  }
  return payload;
}

export async function createDevice(device: NewDevice): Promise<Device> {
  const response = await fetch("/devices", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(device),
  });
  if (!response.ok) {
    throw new Error(await errorMessage(response));
  }

  const payload: unknown = await response.json();
  if (!isDevice(payload)) {
    throw new Error("The devices API returned data in an unexpected format.");
  }
  return payload;
}
