import { useEffect, useState, type FormEvent } from "react";

import { createDevice, fetchDevices } from "./api";
import type {
  Device,
  DeviceStatus,
  DeviceType,
  NewDevice,
} from "./types";

type RequestState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "loaded"; devices: Device[] };

const EMPTY_FORM: NewDevice = {
  name: "",
  device_type: "router",
  ip_address: "",
  status: "online",
};

function App() {
  const [inventoryState, setInventoryState] = useState<RequestState>({
    status: "loading",
  });
  const [listState, setListState] = useState<RequestState>({
    status: "loading",
  });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | DeviceStatus>("all");
  const [deviceType, setDeviceType] = useState<"all" | DeviceType>("all");
  const [refreshToken, setRefreshToken] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<NewDevice>(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setInventoryState({ status: "loading" });

    fetchDevices({}, controller.signal)
      .then((devices) => setInventoryState({ status: "loaded", devices }))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        const message =
          error instanceof Error ? error.message : "An unexpected error occurred.";
        setInventoryState({ status: "error", message });
      });

    return () => controller.abort();
  }, [refreshToken]);

  useEffect(() => {
    const controller = new AbortController();
    setListState({ status: "loading" });
    const filters = {
      search,
      status: status === "all" ? undefined : status,
      device_type: deviceType === "all" ? undefined : deviceType,
    };

    fetchDevices(filters, controller.signal)
      .then((devices) => setListState({ status: "loaded", devices }))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        const message =
          error instanceof Error ? error.message : "An unexpected error occurred.";
        setListState({ status: "error", message });
      });

    return () => controller.abort();
  }, [search, status, deviceType, refreshToken]);

  const devices = listState.status === "loaded" ? listState.devices : [];
  const inventory =
    inventoryState.status === "loaded" ? inventoryState.devices : [];
  const onlineCount = inventory.filter(
    (device) => device.status.toLowerCase() === "online",
  ).length;
  const offlineCount = inventory.filter(
    (device) => device.status.toLowerCase() === "offline",
  ).length;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setSuccessMessage("");
    setSubmitting(true);

    try {
      const created = await createDevice({
        ...form,
        name: form.name.trim(),
        ip_address: form.ip_address.trim(),
      });
      setForm(EMPTY_FORM);
      setFormOpen(false);
      setSuccessMessage(`${created.name} was added to the inventory.`);
      setRefreshToken((current) => current + 1);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "An unexpected error occurred.";
      setFormError(message);
    } finally {
      setSubmitting(false);
    }
  }

  function clearFilters() {
    setSearch("");
    setStatus("all");
    setDeviceType("all");
  }

  const filtersAreActive =
    search.trim().length > 0 || status !== "all" || deviceType !== "all";

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="NetPulse home">
          <span className="brand-mark" aria-hidden="true">
            N
          </span>
          <span>NetPulse</span>
        </a>
        <span className="live-indicator">
          <span aria-hidden="true" />
          Live inventory
        </span>
      </header>

      <section className="dashboard" aria-labelledby="page-title">
        <div className="page-heading">
          <div>
            <p className="eyebrow">NETWORK OPERATIONS</p>
            <h1 id="page-title">Device overview</h1>
            <p className="subtitle">
              Monitor the devices connected to your network.
            </p>
          </div>
          <button
            className="primary-button"
            type="button"
            onClick={() => {
              setFormError("");
              setSuccessMessage("");
              setFormOpen((open) => !open);
            }}
            aria-expanded={formOpen}
            aria-controls="add-device-form"
          >
            {formOpen ? "Close form" : "＋ Add Device"}
          </button>
        </div>

        {inventoryState.status === "error" && (
          <div className="notice error-notice" role="alert">
            Unable to load the full inventory: {inventoryState.message}
          </div>
        )}
        {successMessage && (
          <div className="notice success-notice" role="status">
            {successMessage}
          </div>
        )}

        {formOpen && (
          <section className="form-panel" aria-labelledby="form-title">
            <div className="form-heading">
              <div>
                <h2 id="form-title">Register a device</h2>
                <p>Enter the device details to add it to your network inventory.</p>
              </div>
              <button
                className="text-button"
                type="button"
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </button>
            </div>
            <form
              id="add-device-form"
              className="device-form"
              onSubmit={handleSubmit}
            >
              <label>
                Device name
                <input
                  required
                  maxLength={120}
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  placeholder="Chennai-Edge-Router"
                />
              </label>
              <label>
                Device type
                <select
                  value={form.device_type}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      device_type: event.target.value as DeviceType,
                    })
                  }
                >
                  <option value="router">Router</option>
                  <option value="switch">Switch</option>
                  <option value="server">Server</option>
                </select>
              </label>
              <label>
                IP address
                <input
                  required
                  value={form.ip_address}
                  onChange={(event) =>
                    setForm({ ...form, ip_address: event.target.value })
                  }
                  placeholder="192.168.80.10"
                  autoComplete="off"
                />
              </label>
              <label>
                Status
                <select
                  value={form.status}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      status: event.target.value as DeviceStatus,
                    })
                  }
                >
                  <option value="online">Online</option>
                  <option value="offline">Offline</option>
                </select>
              </label>
              {formError && (
                <p className="form-error" role="alert">
                  {formError}
                </p>
              )}
              <div className="form-actions">
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => {
                    setForm(EMPTY_FORM);
                    setFormError("");
                  }}
                  disabled={submitting}
                >
                  Reset
                </button>
                <button
                  className="primary-button"
                  type="submit"
                  disabled={submitting}
                >
                  {submitting ? "Adding device…" : "Add device"}
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="summary-grid" aria-label="Device summary">
          <SummaryCard
            label="Total Devices"
            value={inventoryState.status === "loaded" ? inventory.length : "—"}
            detail="Across your network"
            icon="◎"
            tone="blue"
          />
          <SummaryCard
            label="Online Devices"
            value={inventoryState.status === "loaded" ? onlineCount : "—"}
            detail="Currently reachable"
            icon="↗"
            tone="green"
          />
          <SummaryCard
            label="Offline Devices"
            value={inventoryState.status === "loaded" ? offlineCount : "—"}
            detail="Need attention"
            icon="↘"
            tone="orange"
          />
        </section>

        <section className="inventory-panel" aria-labelledby="inventory-title">
          <div className="panel-heading">
            <div>
              <h2 id="inventory-title">Device inventory</h2>
              <p>Search and filter all registered network devices</p>
            </div>
            {listState.status === "loaded" && (
              <span className="device-count">
                {devices.length} {devices.length === 1 ? "device" : "devices"}
              </span>
            )}
          </div>

          <div className="filter-bar">
            <label className="search-field">
              <span className="sr-only">Search devices by name or IP address</span>
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by name or IP address"
              />
            </label>
            <label>
              <span className="sr-only">Filter by status</span>
              <select
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as "all" | DeviceStatus)
                }
              >
                <option value="all">All statuses</option>
                <option value="online">Online</option>
                <option value="offline">Offline</option>
              </select>
            </label>
            <label>
              <span className="sr-only">Filter by device type</span>
              <select
                value={deviceType}
                onChange={(event) =>
                  setDeviceType(event.target.value as "all" | DeviceType)
                }
              >
                <option value="all">All device types</option>
                <option value="router">Router</option>
                <option value="switch">Switch</option>
                <option value="server">Server</option>
              </select>
            </label>
            <button
              className="text-button clear-button"
              type="button"
              onClick={clearFilters}
              disabled={!filtersAreActive}
            >
              Clear filters
            </button>
          </div>

          {listState.status === "loading" && (
            <div className="message-state" role="status">
              <span className="spinner" aria-hidden="true" />
              Loading device inventory…
            </div>
          )}
          {listState.status === "error" && (
            <div className="message-state error-state" role="alert">
              <span className="state-icon" aria-hidden="true">
                !
              </span>
              <div>
                <strong>Unable to load devices</strong>
                <p>{listState.message} Check that the NetPulse API is running.</p>
              </div>
            </div>
          )}
          {listState.status === "loaded" && devices.length === 0 && (
            <div className="message-state" role="status">
              {filtersAreActive
                ? "No devices match these filters. Try changing or clearing your filters."
                : "No devices found. Add devices to your inventory to see them here."}
            </div>
          )}
          {listState.status === "loaded" && devices.length > 0 && (
            <div className="table-scroll">
              <table>
                <caption className="sr-only">Network device inventory</caption>
                <thead>
                  <tr>
                    <th scope="col">ID</th>
                    <th scope="col">Name</th>
                    <th scope="col">Type</th>
                    <th scope="col">IP address</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {devices.map((device) => (
                    <tr key={device.device_id}>
                      <td className="device-id" title={device.device_id}>
                        {device.device_id}
                      </td>
                      <td className="device-name">{device.name}</td>
                      <td>
                        <span className="type-label">{device.device_type}</span>
                      </td>
                      <td className="ip-address">{device.ip_address}</td>
                      <td>
                        <span
                          className={`status-badge ${device.status.toLowerCase() === "online" ? "status-online" : "status-offline"}`}
                        >
                          <span aria-hidden="true" />
                          {device.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <footer className="page-footer">
          <span>NetPulse Network Monitor</span>
          <span>Inventory data is served by your local API</span>
        </footer>
      </section>
    </main>
  );
}

type SummaryCardProps = {
  label: string;
  value: number | string;
  detail: string;
  icon: string;
  tone: "blue" | "green" | "orange";
};

function SummaryCard({ label, value, detail, icon, tone }: SummaryCardProps) {
  return (
    <article className="summary-card">
      <div className={`summary-icon icon-${tone}`} aria-hidden="true">
        {icon}
      </div>
      <p className="summary-label">{label}</p>
      <div className="summary-value">{value}</div>
      <p className="summary-detail">{detail}</p>
    </article>
  );
}

export default App;
