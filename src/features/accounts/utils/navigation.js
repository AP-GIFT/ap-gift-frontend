/** Only same-site relative paths are followed after sign-in (no open redirects). */
export function safeReturnPath(value, fallback) {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : fallback
}
