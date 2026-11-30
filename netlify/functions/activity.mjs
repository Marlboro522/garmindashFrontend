// The browser calls this same-origin function; only the function contacts Go.
export default async (request, context) => {
  if (request.method !== "GET") {
    return new Response("Method not allowed", {
      status: 405,
      headers: { Allow: "GET" },
    });
  }

  const url = process.env.TELEMETRY_API_URL;
  if (!url) {
    return Response.json(
      { error: "Telemetry backend not configured" },
      { status: 503 },
    );
  }

  try {
    const headers = { Accept: "application/json" };

    if (context.ip) {
      headers["X-Real-IP"] = context.ip;
    }
    // Optional backend secret, configured in Netlify environment variables.
    if (process.env.TELEMETRY_API_TOKEN) {
      headers.Authorization = `Bearer ${process.env.TELEMETRY_API_TOKEN}`;
    }
    console.log("Netlify context IP:", context?.ip);
    console.log("Forwarding X-Real-IP:", headers["X-Real-IP"]);
    const upstream = await fetch(url, {
      method: "GET",
      headers,
      signal: AbortSignal.timeout(10000),
    });
    if (!upstream.ok) {
      return Response.json(
        { error: "Telemetry backend unavailable" },
        { status: 502 },
      );
    }
    const data = await upstream.json();
    if (!data || typeof data !== "object" || !data.metrics || !data.history) {
      return Response.json(
        { error: "Unexpected backend response" },
        { status: 502 },
      );
    }
    return Response.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Telemetry proxy failure:", error);
    return Response.json(
      { error: "Failed to retrieve telemetry" },
      { status: 502 },
    );
  }
};
