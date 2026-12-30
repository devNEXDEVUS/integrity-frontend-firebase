import { useState } from 'react'
import { WELL_STATUS_LABELS } from '../../../domain/model/enums.js'
import { toEpochMs } from '../../../domain/model/common.js'
import { formatDate, formatDateTime, formatNumber } from '../../../shared/format.js'
import { DataTable } from '../../components/Table.jsx'
import { Badge } from '../../components/Badge.jsx'
import { DetailList } from '../../components/Layout.jsx'
import { Modal } from '../../components/Modal.jsx'

const yesNo = (v) => (v ? <Badge tone="red">Sí</Badge> : <Badge>No</Badge>)
const hour = (ms) => (ms ? formatDateTime(toEpochMs(ms)).slice(11, 16) : '—')

function ReportDetail({ report, onClose }) {
  return (
    <Modal open title={`Informe · ${report.wellName}`} onClose={onClose} size="lg">
      <DetailList
        items={[
          ['Fecha', formatDate(toEpochMs(report.reportDate))],
          ['Turno', `${hour(report.shiftStart)} – ${hour(report.shiftEnd)}`],
          ['Operador', report.operatorName],
          ['Estado del pozo', WELL_STATUS_LABELS[report.wellStatus] ?? report.wellStatus],
          ['Presión TP (psi)', formatNumber(report.tubingPressurePsi)],
          ['Presión TR (psi)', formatNumber(report.casingPressurePsi)],
          ['Presión anular (psi)', formatNumber(report.annulusPressurePsi)],
          ['Estrangulador', report.chokeSize],
          ['Temperatura cabezal (°C)', formatNumber(report.wellheadTempC)],
          ['Clima', report.weather],
          ['Válvulas', report.valvesState],
          ['Fuga detectada', yesNo(report.leakDetected)],
          ['Umbral superado', yesNo(report.thresholdExceeded)],
          ['Acción tomada', report.actionTaken],
          ['Incidentes', report.incidents],
          ['Observaciones', report.observations],
        ]}
      />
    </Modal>
  )
}

/** Operator reports (read-only: they are filled in the app). */
export function ReportsTable({ reports, showWell = true }) {
  const [selected, setSelected] = useState(null)
  const columns = [
    { key: 'date', header: 'Fecha', render: (r) => formatDate(toEpochMs(r.reportDate)) },
    ...(showWell ? [{ key: 'wellName', header: 'Pozo' }] : []),
    { key: 'operatorName', header: 'Operador' },
    { key: 'status', header: 'Estado', render: (r) => WELL_STATUS_LABELS[r.wellStatus] ?? '—' },
    {
      key: 'tp',
      header: 'TP / TR (psi)',
      render: (r) => `${formatNumber(r.tubingPressurePsi)} / ${formatNumber(r.casingPressurePsi)}`,
    },
    { key: 'leak', header: 'Fuga', render: (r) => yesNo(r.leakDetected) },
    { key: 'threshold', header: 'Umbral', render: (r) => yesNo(r.thresholdExceeded) },
  ]
  return (
    <>
      <DataTable rows={reports} columns={columns} onRowClick={setSelected} empty="No hay informes de operador" />
      {selected && <ReportDetail report={selected} onClose={() => setSelected(null)} />}
    </>
  )
}
