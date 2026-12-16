/**
 * Safely convert Axios / FastAPI errors (including HTTP 422 validation arrays)
 * into a human-readable string so React never attempts to render an object child.
 */
export function formatApiError(error, fallback = 'Something went wrong. Please try again.') {
  const detail = error?.response?.data?.detail
  if (typeof detail === 'string' && detail.trim()) {
    return detail.trim()
  }
  if (Array.isArray(detail) && detail.length > 0) {
    const messages = detail
      .map((item) => {
        if (typeof item === 'string') return item
        if (item && typeof item === 'object' && typeof item.msg === 'string') {
          const field = Array.isArray(item.loc)
            ? item.loc.filter((part) => part !== 'body' && part !== 'query').join('.')
            : ''
          return field ? `${field}: ${item.msg}` : item.msg
        }
        return ''
      })
      .filter(Boolean)
    if (messages.length > 0) return messages.join(' • ')
  }
  if (error?.code === 'ECONNABORTED') {
    return 'The request timed out. Please check your connection and try again.'
  }
  if (!error?.response && error?.message) {
    return 'Unable to reach the server. Please verify your connection and try again.'
  }
  return fallback
}

/** Decode JSON error bodies returned as Blob on responseType: 'blob' requests. */
export async function formatBlobApiError(error, fallback = 'Request failed. Please try again.') {
  const data = error?.response?.data
  if (data instanceof Blob && (data.type.includes('json') || data.size < 4096)) {
    try {
      const parsed = JSON.parse(await data.text())
      return formatApiError({ response: { data: parsed } }, fallback)
    } catch {
      return fallback
    }
  }
  return formatApiError(error, fallback)
}
