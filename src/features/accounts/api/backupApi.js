import { api } from '../../../services/api.js'

// Owner-only backup management (/api/v1/admin/backups).

export const fetchBackupStatus = () => api.get('/admin/backups/status').then((r) => r.data)
export const fetchBackups = () => api.get('/admin/backups').then((r) => r.data)
export const createBackup = () => api.post('/admin/backups').then((r) => r.data)
export const restoreBackup = (reference, body) =>
  api.post(`/admin/backups/${encodeURIComponent(reference)}/restore`, body, { timeout: 15 * 60 * 1000 }).then((r) => r.data)

/** Downloads through the authenticated client (the token is not in the URL) and saves the file. */
export async function downloadBackup(reference) {
  const response = await api.get(`/admin/backups/${encodeURIComponent(reference)}/download`, {
    responseType: 'blob',
    timeout: 10 * 60 * 1000,
  })
  const url = URL.createObjectURL(response.data)
  const link = document.createElement('a')
  link.href = url
  link.download = `${reference}.dump`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
