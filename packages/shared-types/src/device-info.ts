export type DeviceInfo = {
  browser?: {
    name?: string;
    version?: string;
  };
  os?: {
    name?: string;
    version?: string;
  };
  device?: {
    model?: string;
    type?: string;
    vendor?: string;
  };
  geolocation?: {
    city?: string;
    country?: string;
    flag?: string;
    region?: string;
    latitude?: number | string;
    longitude?: number | string;
    timezone?: string;
  };
  ipAddress?: string;
};
