// Small wrapper around fetch() used by every page.
async function apiRequest(path, options = {}) {
  const config = {
    method: options.method || "GET",
    headers: { "Content-Type": "application/json" },
  };
  if (options.body !== undefined) {
    config.body = JSON.stringify(options.body);
  }

  let response;
  try {
    response = await fetch(API_BASE_URL + path, config);
  } catch (networkError) {
    throw new Error("Cannot reach the server. Check that the backend is running.");
  }

  let data = null;
  try {
    data = await response.json();
  } catch (parseError) {
    // The response had no JSON body.
  }

  if (!response.ok) {
    throw new Error(readErrorMessage(data, response.status));
  }
  return data;
}

// FastAPI sends errors as { detail: "text" } or { detail: [ { msg, loc } ] }.
function readErrorMessage(data, status) {
  if (data && typeof data.detail === "string") {
    return data.detail;
  }
  if (data && Array.isArray(data.detail) && data.detail.length > 0) {
    return data.detail.map((item) => item.msg).join(". ");
  }
  return "Something went wrong (error " + status + "). Try again.";
}
