// Turns an axios error from the Django API into something a form can show.
// Returns { fieldErrors: { field: "message" }, message: "banner text or empty" }.
export function parseApiError(err, knownFields = []) {
  const response = err?.response;

  if (!response) {
    return { fieldErrors: {}, message: "Unable to reach the server. Please check your connection." };
  }

  const data = response.data;

  // 429 (too many attempts) and 503 (temporarily unavailable) come back as { detail: "..." }
  if (response.status === 429) {
    return {
      fieldErrors: {},
      message: data?.detail
        ? `Too many attempts. ${data.detail.replace(/^Request was throttled\.\s*/, "")}`
        : "Too many attempts. Please wait a few minutes and try again.",
    };
  }
  if (response.status >= 500) {
    return {
      fieldErrors: {},
      message: data?.detail || "The service is temporarily unavailable. Please try again in a few minutes.",
    };
  }

  if (data && typeof data === "object") {
    const fieldErrors = {};
    let message = "";
    Object.entries(data).forEach(([field, messages]) => {
      const text = Array.isArray(messages) ? messages.join(" ") : String(messages);
      if (knownFields.includes(field)) {
        fieldErrors[field] = text;
      } else if (!message) {
        message = text;
      }
    });
    return { fieldErrors, message };
  }

  return { fieldErrors: {}, message: "Something went wrong. Please try again." };
}
