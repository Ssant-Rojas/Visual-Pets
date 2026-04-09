export default function LicenseExpiredScreen({ license = {} }) {
  const { expiryDate, product = 'Pets Barber', vendor = 'Infraxel' } = license

  const formattedDate = expiryDate
    ? new Date(expiryDate + 'T00:00:00').toLocaleDateString('es', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : null

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-purple-950 to-gray-900">
      <div className="w-full max-w-md text-center px-6">
        {/* Icon */}
        <div className="w-24 h-24 rounded-full bg-red-500/20 border-2 border-red-500/40 flex items-center justify-center mx-auto mb-6">
          <span className="text-5xl">🔒</span>
        </div>

        {/* Branding */}
        <p className="text-purple-400 text-sm font-semibold uppercase tracking-widest mb-2">
          {product}
        </p>

        {/* Title */}
        <h1 className="text-2xl font-bold text-white mb-3">
          Período de prueba finalizado
        </h1>

        {/* Message */}
        <p className="text-gray-400 text-sm leading-relaxed mb-6">
          {formattedDate ? (
            <>Tu licencia gratuita venció el <span className="text-white font-medium">{formattedDate}</span>. </>
          ) : null}
          Para continuar usando el sistema, contacta a{' '}
          <span className="text-purple-400 font-medium">{vendor}</span> para activar tu plan.
        </p>

        {/* Divider */}
        <div className="border-t border-gray-700 my-6" />

        {/* Contact card */}
        <div className="bg-gray-800/60 rounded-xl p-5 text-left space-y-2">
          <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold mb-3">Contactar soporte</p>
          <div className="flex items-center gap-3 text-sm text-gray-300">
            <span className="text-base">🌐</span>
            <span>infraxellab.com</span>
          </div>
          <div className="flex items-center gap-3 text-sm text-gray-300">
            <span className="text-base">📧</span>
            <span>gerencia@infraxellab.com</span>
          </div>
        </div>

        {/* Footer */}
        <p className="text-gray-600 text-xs mt-8">
          {product} · Powered by {vendor}
        </p>
      </div>
    </div>
  )
}
