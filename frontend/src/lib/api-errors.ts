/** Friendly, actionable error when the API doesn't respond within the timeout. */
export function serverTimeoutError(): Error {
  return new Error("Our server is taking a moment to respond. Please try again in a few seconds.");
}

/** Friendly, actionable error when the browser can't reach the API at all. */
export function serverConnectionError(): Error {
  return new Error("Can't reach our server right now. Check your connection and try again.");
}

/** Maps raw fetch/AbortError exceptions to a friendly error message. */
export function friendlyApiError(err: unknown): Error {
  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    if (
      err.name === "AbortError" ||
      msg.includes("aborted") ||
      msg.includes("timed out") ||
      msg.includes("taking too long")
    ) {
      return serverTimeoutError();
    }
    if (msg.includes("failed to fetch") || msg.includes("networkerror") || msg.includes("load failed")) {
      return serverConnectionError();
    }
    return err;
  }
  return new Error("Something went wrong. Please try again.");
}
