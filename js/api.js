// Set to false when the Netlify Function can reach your Go backend.
export const USE_MOCK_DATA = false;

const DATA_URL = USE_MOCK_DATA
  ? "./data/sample.json"
  : "/.netlify/functions/activity";

export async function getTelemetry() {
  const response = await fetch(DATA_URL, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Telemetry request failed: HTTP ${response.status}`);
  }
  const data = await response.json();
  if (!data || typeof data !== "object" || !data.metrics || !data.history) {
    throw new Error("Unexpected telemetry JSON structure");
  }
  return data;
}
