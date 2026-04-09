import { useState } from 'react'
import { format, subDays } from 'date-fns'
import { es } from 'date-fns/locale'
import toast from 'react-hot-toast'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { Capacitor } from '@capacitor/core'
import { Filesystem, Directory } from '@capacitor/filesystem'
import { FileOpener } from '@capawesome-team/capacitor-file-opener'
import { LocalNotifications } from '@capacitor/local-notifications'
import { appointmentService } from '../services/appointmentService'

const today = () => format(new Date(), 'yyyy-MM-dd')
const daysAgo = (n) => format(subDays(new Date(), n), 'yyyy-MM-dd')
const fmtCurrency = (v) => v ? `$${Number(v).toLocaleString('es-CO')}` : '-'

const PRESETS = [
  { label: 'Hoy',         from: () => today(),      to: () => today() },
  { label: 'Últimos 7d',  from: () => daysAgo(6),   to: () => today() },
  { label: 'Últimos 15d', from: () => daysAgo(14),  to: () => today() },
  { label: 'Últimos 30d', from: () => daysAgo(29),  to: () => today() },
]

export default function SalesPage() {
  const [from, setFrom] = useState(today())
  const [to, setTo] = useState(today())
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)
  const [downloading, setDownloading] = useState(false)

  const applyPreset = (p) => {
    const f = p.from(); const t = p.to()
    setFrom(f); setTo(t)
    fetchReport(f, t)
  }

  const fetchReport = async (f = from, t = to) => {
    if (!f || !t) return
    if (f > t) { toast.error('La fecha de inicio no puede ser mayor a la fecha fin'); return }
    setLoading(true)
    try {
      const data = await appointmentService.getSales(f, t)
      setReport(data)
    } catch { toast.error('Error al cargar reporte') }
    finally { setLoading(false) }
  }

  const buildDoc = () => {
    const doc = new jsPDF()
    doc.setFontSize(18)
    doc.setTextColor(88, 28, 135)
    doc.text('Pets Barber', 14, 18)
    doc.setFontSize(11)
    doc.setTextColor(100)
    doc.text('Reporte de Ventas', 14, 26)
    doc.setFontSize(10)
    doc.setTextColor(60)
    const fromFmt = format(new Date(from + 'T12:00:00'), "d 'de' MMMM yyyy", { locale: es })
    const toFmt   = format(new Date(to   + 'T12:00:00'), "d 'de' MMMM yyyy", { locale: es })
    doc.text(`Período: ${fromFmt} — ${toFmt}`, 14, 34)
    doc.text(`Generado: ${format(new Date(), 'dd/MM/yyyy HH:mm')}`, 14, 40)
    doc.setFillColor(245, 243, 255)
    doc.roundedRect(14, 44, 182, 18, 2, 2, 'F')
    doc.setFontSize(10)
    doc.setTextColor(88, 28, 135)
    doc.text(`Servicios completados: ${report.count}`, 20, 52)
    doc.setFontSize(12)
    doc.setFont('helvetica', 'bold')
    doc.text(`Total ventas: ${fmtCurrency(report.total)}`, 20, 58)
    doc.setFont('helvetica', 'normal')
    autoTable(doc, {
      startY: 68,
      head: [['#', 'Fecha', 'Mascota', 'Dueño', 'Servicio', 'Empleado', 'Precio']],
      body: report.items.map((item, i) => [
        i + 1,
        item.fechaHora ? format(new Date(item.fechaHora), 'dd/MM/yyyy HH:mm') : '-',
        item.petNombre,
        item.ownerNombre,
        item.servicio,
        item.empleadoNombre || 'Sin asignar',
        fmtCurrency(item.precio),
      ]),
      foot: [['', '', '', '', '', 'TOTAL', fmtCurrency(report.total)]],
      headStyles: { fillColor: [88, 28, 135], textColor: 255, fontSize: 9 },
      footStyles: { fillColor: [237, 233, 254], textColor: [88, 28, 135], fontStyle: 'bold' },
      bodyStyles: { fontSize: 9 },
      alternateRowStyles: { fillColor: [250, 248, 255] },
      columnStyles: { 6: { halign: 'right' } },
      margin: { left: 14, right: 14 },
    })
    return doc
  }

  const downloadPDF = async () => {
    if (!report) return
    setDownloading(true)
    const fileName = `ventas_${from}_${to}.pdf`
    try {
      const doc = buildDoc()
      if (Capacitor.isNativePlatform()) {
        const base64 = doc.output('datauristring').split(',')[1]
        await Filesystem.requestPermissions()
        const written = await Filesystem.writeFile({
          path: `Download/${fileName}`,
          data: base64,
          directory: Directory.ExternalStorage,
          recursive: true,
        })
        toast.success(`PDF guardado en Descargas`)
        await FileOpener.open({ filePath: written.uri, contentType: 'application/pdf' })
        const perm = await LocalNotifications.requestPermissions()
        if (perm.display === 'granted') {
          await LocalNotifications.schedule({
            notifications: [{
              id: Math.floor(Math.random() * 2000000000),
              title: '✅ PDF guardado',
              body: `${fileName} listo en Descargas`,
              schedule: { at: new Date(Date.now() + 300) },
            }]
          })
        }
      } else {
        doc.save(fileName)
        toast.success(`PDF descargado: ${fileName}`)
      }
    } catch (err) {
      const msg = err?.message?.toLowerCase() ?? ''
      const isCanceled = err?.name === 'AbortError' || msg.includes('cancel')
      if (!isCanceled) {
        toast.error(`${err?.name}: ${err?.message}`)
      }
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reporte de Ventas</h1>
          <p className="text-sm text-gray-500 mt-1">Solo visible para administradores</p>
        </div>
        {report && (
          <button className="btn-primary" onClick={downloadPDF} disabled={downloading}>
            {downloading ? 'Generando...' : '📄 Descargar PDF'}
          </button>
        )}
      </div>

      {/* Filtros */}
      <div className="card mb-6">
        <div className="flex flex-wrap gap-2 mb-4">
          {PRESETS.map(p => (
            <button key={p.label}
              className="text-sm px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:border-purple-400 hover:text-purple-700 transition-colors"
              onClick={() => applyPreset(p)}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[130px]">
            <label className="label">Desde</label>
            <input type="date" className="input-field" value={from}
              max={to} onChange={e => setFrom(e.target.value)} />
          </div>
          <div className="flex-1 min-w-[130px]">
            <label className="label">Hasta</label>
            <input type="date" className="input-field" value={to}
              min={from} max={today()} onChange={e => setTo(e.target.value)} />
          </div>
          <button className="btn-primary w-full sm:w-auto" onClick={() => fetchReport()} disabled={loading}>
            {loading ? 'Cargando...' : '🔍 Consultar'}
          </button>
        </div>
      </div>

      {/* Resultados */}
      {report && (
        <>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="card bg-purple-50 border border-purple-100">
              <p className="text-xs sm:text-sm text-purple-600 font-medium">Servicios completados</p>
              <p className="text-3xl sm:text-4xl font-bold text-purple-800 mt-1">{report.count}</p>
            </div>
            <div className="card bg-green-50 border border-green-100">
              <p className="text-xs sm:text-sm text-green-600 font-medium">Total en ventas</p>
              <p className="text-2xl sm:text-4xl font-bold text-green-800 mt-1">{fmtCurrency(report.total)}</p>
            </div>
          </div>

          <div className="table-container">
            {report.items.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <p className="text-3xl mb-2">📊</p>
                <p>No hay ventas en este período</p>
              </div>
            ) : (
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="table-header">Fecha</th>
                    <th className="table-header">Mascota</th>
                    <th className="table-header hidden md:table-cell">Dueño</th>
                    <th className="table-header hidden sm:table-cell">Servicio</th>
                    <th className="table-header hidden lg:table-cell">Empleado</th>
                    <th className="table-header text-right">Precio</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {report.items.map(item => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="table-cell text-gray-700 whitespace-nowrap">
                        {item.fechaHora ? format(new Date(item.fechaHora), 'dd/MM/yy') : '-'}
                      </td>
                      <td className="table-cell font-medium">
                        {item.petNombre}
                        <span className="sm:hidden block text-xs text-gray-400">{item.servicio}</span>
                      </td>
                      <td className="table-cell text-gray-600 hidden md:table-cell">{item.ownerNombre}</td>
                      <td className="table-cell hidden sm:table-cell">{item.servicio}</td>
                      <td className="table-cell text-gray-500 hidden lg:table-cell">{item.empleadoNombre || 'Sin asignar'}</td>
                      <td className="table-cell text-right font-semibold text-green-700 whitespace-nowrap">
                        {item.precio ? fmtCurrency(item.precio) : <span className="text-gray-400">-</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-purple-50 border-t-2 border-purple-200">
                  <tr>
                    <td colSpan="5" className="table-cell font-bold text-purple-800">Total</td>
                    <td className="table-cell text-right font-bold text-purple-800 text-lg whitespace-nowrap">
                      {fmtCurrency(report.total)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            )}
          </div>
        </>
      )}

      {!report && !loading && (
        <div className="card text-center py-16 text-gray-400">
          <p className="text-4xl mb-3">💰</p>
          <p>Selecciona un período y haz clic en "Consultar"</p>
        </div>
      )}
    </div>
  )
}