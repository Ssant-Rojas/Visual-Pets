// La validez de la licencia se consulta desde el backend.
// Para activar/renovar, cambia LICENSE_EXPIRY_DATE en Railway y redespliega.
export async function fetchLicenseStatus() {
  const res = await fetch('/api/license/status')
  return res.json()
}
