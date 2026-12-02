export type Device = {
  device_id: string;
  name: string;
  device_type: string;
  ip_address: string;
  status: string;
};

export type DeviceStatus = "online" | "offline";
export type DeviceType = "router" | "switch" | "server";

export type DeviceFilters = {
  search?: string;
  status?: DeviceStatus;
  device_type?: DeviceType;
};

export type NewDevice = {
  name: string;
  device_type: DeviceType;
  ip_address: string;
  status: DeviceStatus;
};
