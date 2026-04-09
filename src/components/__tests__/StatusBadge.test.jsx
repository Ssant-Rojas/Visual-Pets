import { render, screen } from '@testing-library/react'
import StatusBadge from '../StatusBadge'

describe('StatusBadge', () => {

  // ─── Estados de citas ────────────────────────────────────────────────

  it('PENDIENTE → texto "Pendiente" con clase amarilla', () => {
    render(<StatusBadge status="PENDIENTE" />)
    const badge = screen.getByText('Pendiente')
    expect(badge).toBeInTheDocument()
    expect(badge.className).toContain('yellow')
  })

  it('COMPLETADA → texto "Completada" con clase verde', () => {
    render(<StatusBadge status="COMPLETADA" />)
    const badge = screen.getByText('Completada')
    expect(badge).toBeInTheDocument()
    expect(badge.className).toContain('green')
  })

  it('CANCELADA → texto "Cancelada" con clase roja', () => {
    render(<StatusBadge status="CANCELADA" />)
    const badge = screen.getByText('Cancelada')
    expect(badge.className).toContain('red')
  })

  it('EN_PROGRESO → texto "En progreso"', () => {
    render(<StatusBadge status="EN_PROGRESO" />)
    expect(screen.getByText('En progreso')).toBeInTheDocument()
  })

  it('CONFIRMADA → texto "Confirmada"', () => {
    render(<StatusBadge status="CONFIRMADA" />)
    expect(screen.getByText('Confirmada')).toBeInTheDocument()
  })

  // ─── Estados de usuarios ─────────────────────────────────────────────

  it('active=true → texto "Activo" con clase verde', () => {
    render(<StatusBadge status={true} />)
    const badge = screen.getByText('Activo')
    expect(badge).toBeInTheDocument()
    expect(badge.className).toContain('green')
  })

  it('active=false → texto "Inactivo" con clase gris', () => {
    render(<StatusBadge status={false} />)
    const badge = screen.getByText('Inactivo')
    expect(badge).toBeInTheDocument()
    expect(badge.className).toContain('gray')
  })

  // ─── Estado desconocido ──────────────────────────────────────────────

  it('estado desconocido → renderiza el texto tal cual', () => {
    render(<StatusBadge status="CUSTOM_STATUS" />)
    expect(screen.getByText('CUSTOM_STATUS')).toBeInTheDocument()
  })
})
