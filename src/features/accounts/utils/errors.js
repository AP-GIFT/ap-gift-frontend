/** Maps backend fieldErrors ([{ field, message }]) to { field: message } for form inputs. */
export function fieldErrorMap(error) {
  const map = {}
  for (const { field, message } of error?.fieldErrors ?? []) {
    if (!map[field]) map[field] = message
  }
  return map
}

/** Friendly text for the API error, including wait time for rate limits. */
export function errorMessage(error) {
  if (!error) return null
  if (error.status === 429 && error.retryAfter) {
    const minutes = Math.ceil(error.retryAfter / 60)
    return `${error.message} (try again in ${error.retryAfter < 90 ? `${error.retryAfter} seconds` : `${minutes} minutes`}).`
  }
  return error.message
}
