/** Shown when the build has no Firebase configuration (.env.local missing). */
export function ConfigErrorScreen({ message }) {
  return (
    <div className="flex min-h-full items-center justify-center p-6">
      <div className="max-w-lg rounded-xl border border-red-200 bg-white p-6 shadow-sm">
        <h1 className="text-lg font-semibold text-red-700">Configuración incompleta</h1>
        <p className="mt-2 text-sm text-slate-600">{message}</p>
        <p className="mt-4 text-xs text-slate-500">Consulta el README del proyecto (sección «Configuración»).</p>
      </div>
    </div>
  )
}
