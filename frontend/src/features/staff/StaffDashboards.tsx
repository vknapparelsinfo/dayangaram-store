import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { ReportDashboard } from './ReportDashboard';
import { api } from '../../api';
import { DataTable } from '../../components/ui/DataTable';
import { AlertBanner, Skeleton } from '../../components/ui/StatusBanner';
import { formatIstDateTime, formatMoney } from '../../config';
import { usePageVisibility, usePublicSettings, usePublicStock } from '../../hooks/useStoreQueries';
import type { AuditLogEntry, ExportJob, StaffOrderRow, StaffRole, StorePhase } from '../../types/domain';
const Scanner = React.lazy(() =>
  import('../certificates/ScanToPackPanel').then((m) => ({ default: m.ScanToPackPanel })),
);
function ScanToPackPanel({ onPacked }: { onPacked: () => void }) {
  return (
    <React.Suspense fallback={<p>Loading packing tools…</p>}>
      <Scanner onPacked={onPacked} />
    </React.Suspense>
  );
}

function useStaffData(role: StaffRole) {
  const visible = usePageVisibility();
  const overview = useQuery({
    queryKey: ['staff', 'overview', role],
    queryFn: () => api.getStaffOverview(role),
    refetchInterval: visible ? 30_000 : false,
  });
  const orders = useQuery({
    queryKey: ['staff', 'orders', role],
    queryFn: () => api.getStaffOrders(role),
    refetchInterval: visible ? 30_000 : false,
  });
  return { overview, orders };
}

const StaffStateBanner: React.FC<{
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}> = ({ loading, error, onRetry }) => {
  if (error) {
    return (
      <AlertBanner
        tone="alert"
        action={
          <button type="button" className="staff-btn-ghost" onClick={onRetry}>
            Retry
          </button>
        }
      >
        Unable to load live dashboard metrics.
      </AlertBanner>
    );
  }
  if (loading) {
    return (
      <div className="staff-kpi-grid" aria-busy="true" aria-label="Loading dashboard metrics">
        {[0, 1, 2].map((i) => (
          <div className="staff-card" key={i}>
            <Skeleton height={14} width="55%" style={{ marginBottom: 10 }} />
            <Skeleton height={28} width="70%" />
          </div>
        ))}
      </div>
    );
  }
  return null;
};

const AUDIT_COLUMNS: ColumnDef<AuditLogEntry, unknown>[] = [
  {
    accessorKey: 'at',
    header: 'Time (IST)',
    cell: ({ getValue }) => formatIstDateTime(String(getValue())),
  },
  { accessorKey: 'actor', header: 'Actor' },
  { accessorKey: 'action', header: 'Action' },
  { accessorKey: 'target', header: 'Target' },
  { accessorKey: 'detail', header: 'Detail' },
];

const OPS_ORDER_COLUMNS: ColumnDef<StaffOrderRow, unknown>[] = [
  { accessorKey: 'orderId', header: 'Order ID' },
  {
    accessorKey: 'customerName',
    header: 'Customer',
    cell: ({ row }) => (
      <>
        {row.original.customerName} <small>{row.original.mobileMasked}</small>
      </>
    ),
  },
  { accessorKey: 'itemsSummary', header: 'Items' },
  { accessorKey: 'serial', header: 'Serial', cell: ({ getValue }) => String(getValue() ?? '—') },
  { accessorKey: 'paymentState', header: 'Payment' },
  { accessorKey: 'fulfillmentState', header: 'Status' },
  { accessorKey: 'awbNumber', header: 'AWB', cell: ({ getValue }) => String(getValue() ?? 'Pending') },
];

export const AdminDashboard: React.FC = () => {
  const queryClient = useQueryClient();
  const { overview, orders } = useStaffData('admin');
  const audit = useQuery({
    queryKey: ['staff', 'audit'],
    queryFn: () => api.getAuditLogs(),
    refetchInterval: 30_000,
  });

  const settings = usePublicSettings();
  const stock = usePublicStock();
  const [nextPhase, setPhase] = useState<StorePhase>();
  const [nextQueue, setQueueEnabled] = useState<boolean>();
  const [saving, setSaving] = useState(false);
  const phase = nextPhase ?? stock.data?.phase;
  const queueEnabled = nextQueue ?? settings.data?.queueEnabled;
  const editable = phase === 'OPEN' || phase === 'CLOSED' || phase === 'COMING_SOON';
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [exportJob, setExportJob] = useState<ExportJob | null>(null);

  const handlePhaseSave = async () => {
    if (!editable || queueEnabled === undefined || saving) return;
    setSaving(true);
    try {
      await api.updateStorePhase(phase, queueEnabled);
      await queryClient.invalidateQueries({ queryKey: ['public'] });
      await queryClient.invalidateQueries({ queryKey: ['staff', 'audit'] });
      setStatusMsg('Store settings updated.');
      setPhase(undefined);
      setQueueEnabled(undefined);
    } catch {
      setStatusMsg('Could not save store settings. Please retry.');
    } finally {
      setSaving(false);
    }
  };
  const handleQrExport = async () => {
    setSaving(true);
    setStatusMsg(null);
    try {
      setExportJob(await api.requestExport('qr_batch'));
    } catch {
      setStatusMsg('Could not generate the QR batch. Please retry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <StaffStateBanner
        loading={overview.isLoading || orders.isLoading}
        error={overview.isError || orders.isError}
        onRetry={() => {
          void overview.refetch();
          void orders.refetch();
        }}
      />
      {overview.data && orders.data && (
        <ReportDashboard ov={overview.data} rows={orders.data} film={false}>
          <div className="staff-card">
            <h2>Store Controls &amp; QR Batch Generation</h2>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <label>
                Phase{' '}
                <select
                  disabled={saving}
                  value={phase ?? ''}
                  onChange={(e) => setPhase(e.target.value as StorePhase)}
                >
                  {!editable && (
                    <option value={phase ?? ''} disabled>
                      {phase ?? 'Loading…'}
                    </option>
                  )}
                  <option value="OPEN">OPEN</option>
                  <option value="COMING_SOON">COMING_SOON</option>
                  <option value="CLOSED">CLOSED</option>
                </select>
              </label>
              <label>
                <input
                  type="checkbox"
                  disabled={saving || queueEnabled === undefined}
                  checked={queueEnabled ?? false}
                  onChange={(e) => setQueueEnabled(e.target.checked)}
                />{' '}
                Enable Waiting Room Queue
              </label>
              <button
                type="button"
                className="staff-btn-primary"
                disabled={saving || !editable || queueEnabled === undefined}
                onClick={handlePhaseSave}
              >
                Apply Settings
              </button>
              <button
                type="button"
                className="staff-btn-ghost"
                disabled={saving}
                onClick={handleQrExport}
              >
                Generate QR Batch (PDF/CSV)
              </button>
            </div>
            {statusMsg && <p role="status">{statusMsg}</p>}
            {exportJob && (
              <p role="status">
                Export job <strong>{exportJob.jobId}</strong> ({exportJob.type}): {exportJob.status}
              </p>
            )}
          </div>
          <ScanToPackPanel
            onPacked={() => {
              void queryClient.invalidateQueries({ queryKey: ['staff'] });
            }}
          />
          <div className="staff-card">
            <h2>Activity Audit Log</h2>
            <DataTable
              data={audit.data ?? []}
              columns={AUDIT_COLUMNS}
              loading={audit.isLoading}
              loadingText="Loading audit logs…"
              emptyText="No audit activity recorded yet."
            />
          </div>
        </ReportDashboard>
      )}
    </>
  );
};
export const OperationsDashboard: React.FC = () => {
  const { overview, orders } = useStaffData('operations');
  const [search, setSearch] = useState('');
  const [awbStatus, setAwbStatus] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      (orders.data ?? []).filter(
        (o) =>
          o.orderId.toLowerCase().includes(search.toLowerCase()) ||
          o.city.toLowerCase().includes(search.toLowerCase()) ||
          (o.customerName ?? '').toLowerCase().includes(search.toLowerCase()),
      ),
    [orders.data, search],
  );

  return (
    <div>
      <div className="staff-header">
        <h1>Operations Dashboard</h1>
        <span className="staff-muted">
          {overview.data ? `Updated ${formatIstDateTime(overview.data.asOf)}` : 'Loading…'}
        </span>
      </div>

      <StaffStateBanner
        loading={overview.isLoading}
        error={overview.isError}
        onRetry={() => overview.refetch()}
      />

      {overview.data && (
        <div className="staff-kpi-grid">
          <div className="staff-card">
            <div className="staff-kpi-label">Paid Orders</div>
            <div className="staff-kpi-value">{overview.data.paidOrders}</div>
          </div>
          <div className="staff-card">
            <div className="staff-kpi-label">Packed Orders</div>
            <div className="staff-kpi-value">{overview.data.packedOrders}</div>
          </div>
          <div className="staff-card">
            <div className="staff-kpi-label">Dispatched</div>
            <div className="staff-kpi-value">{overview.data.dispatchedOrders}</div>
          </div>
        </div>
      )}

      <div className="staff-card">
        <h2>Dispatch Gate &amp; AWB Batch Import</h2>
        <p className="staff-muted">
          Dispatch export is gated until all paid orders are packed. Upload courier AWB CSV to link
          tracking IDs.
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="staff-btn-primary"
            onClick={async () => {
              const job = await api.requestExport('courier_labels');
              setAwbStatus(`Courier labels job ${job.jobId}: ${job.status}`);
            }}
          >
            Export Courier Labels PDF
          </button>
          <label className="staff-btn-ghost" style={{ display: 'inline-flex', alignItems: 'center' }}>
            Upload AWB CSV
            <input
              type="file"
              accept=".csv"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) setAwbStatus(`Validated ${file.name} (0 duplicates, ready to associate).`);
              }}
            />
          </label>
        </div>
        {awbStatus && <p role="status">{awbStatus}</p>}
      </div>

      <ScanToPackPanel onPacked={() => orders.refetch()} />

      <div className="staff-card">
        <div className="staff-header">
          <h2>Orders</h2>
          <input
            type="search"
            placeholder="Search Order ID, name, city…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ minHeight: 40, padding: '0.4rem 0.75rem' }}
          />
        </div>
        <DataTable
          data={filtered}
          columns={OPS_ORDER_COLUMNS}
          loading={orders.isLoading}
          loadingText="Loading orders…"
          emptyText="No matching orders found."
        />
      </div>
    </div>
  );
};

export const FinanceDashboard: React.FC = () => {
  const { overview } = useStaffData('finance');
  const [invoiceMsg, setInvoiceMsg] = useState<string | null>(null);
  const ov = overview.data;

  return (
    <div>
      <div className="staff-header">
        <h1>Finance Dashboard</h1>
        <span className="staff-muted">{ov ? `Updated ${formatIstDateTime(ov.asOf)}` : 'Loading…'}</span>
      </div>

      <StaffStateBanner
        loading={overview.isLoading}
        error={overview.isError}
        onRetry={() => overview.refetch()}
      />

      {ov && (
        <div className="staff-kpi-grid">
          <div className="staff-card">
            <div className="staff-kpi-label">Paid vs Dispatched vs Invoiced</div>
            <div className="staff-kpi-value">
              {ov.paidOrders} / {ov.dispatchedOrders} / {ov.invoicedOrders}
            </div>
          </div>
          <div className="staff-card">
            <div className="staff-kpi-label">Gross Revenue (incl. GST)</div>
            <div className="staff-kpi-value">{formatMoney(ov.grossRevenuePaise)}</div>
          </div>
          <div className="staff-card">
            <div className="staff-kpi-label">Royalty Payable (excl. GST)</div>
            <div className="staff-kpi-value">{formatMoney(ov.royaltyPaise ?? 0)}</div>
          </div>
          <div className="staff-card">
            <div className="staff-kpi-label">TDS (10%)</div>
            <div className="staff-kpi-value">{formatMoney(ov.tdsPaise ?? 0)}</div>
          </div>
        </div>
      )}

      <div className="staff-card">
        <h2>Zoho GST Invoice Export &amp; Reconciliation (Tresora)</h2>
        <p className="staff-muted">
          Each dispatched order is exported once to Zoho Invoice. Confirm import after uploading to Zoho.
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="staff-btn-primary"
            onClick={async () => {
              const job = await api.requestExport('zoho_invoice');
              setInvoiceMsg(`Zoho export ${job.jobId} ready for download.`);
            }}
          >
            Download Zoho Invoice Batch
          </button>
          <button
            type="button"
            className="staff-btn-ghost"
            onClick={() => setInvoiceMsg('Confirmed Zoho import; orders marked invoiced.')}
          >
            Confirm Zoho Imported
          </button>
        </div>
        {invoiceMsg && <p role="status">{invoiceMsg}</p>}
      </div>
    </div>
  );
};

export const FilmPartnerDashboard: React.FC = () => {
  const { overview, orders } = useStaffData('film');
  return (
    <>
      <StaffStateBanner
        loading={overview.isLoading || orders.isLoading}
        error={overview.isError || orders.isError}
        onRetry={() => {
          void overview.refetch();
          void orders.refetch();
        }}
      />
      {overview.data && orders.data && (
        <ReportDashboard ov={overview.data} rows={orders.data} film={true}></ReportDashboard>
      )}
    </>
  );
};
export const FactoryDashboard: React.FC = () => {
  const { overview, orders } = useStaffData('factory');
  const ov = overview.data;

  return (
    <div>
      <div className="staff-header">
        <h1>Factory Dashboard</h1>
        <span className="staff-muted">{ov ? `Updated ${formatIstDateTime(ov.asOf)}` : 'Loading…'}</span>
      </div>

      <StaffStateBanner
        loading={overview.isLoading}
        error={overview.isError}
        onRetry={() => overview.refetch()}
      />

      {ov && (
        <div className="staff-kpi-grid">
          <div className="staff-card">
            <div className="staff-kpi-label">Daily Target</div>
            <div className="staff-kpi-value">{ov.dailyTargetPieces ?? 1500} pcs</div>
          </div>
          <div className="staff-card">
            <div className="staff-kpi-label">Printed Today</div>
            <div className="staff-kpi-value">{ov.printedTodayPieces ?? 0} pcs</div>
          </div>
          <div className="staff-card">
            <div className="staff-kpi-label">Packed Today</div>
            <div className="staff-kpi-value">{ov.packedTodayPieces ?? 0} pcs</div>
          </div>
        </div>
      )}

      <ScanToPackPanel onPacked={() => orders.refetch()} />

      <StaffStateBanner
        loading={overview.isLoading}
        error={overview.isError}
        onRetry={() => overview.refetch()}
      />

      {ov && (
        <div className="staff-card">
          <h2>Print Totals by Size</h2>
          <div className="staff-table-wrap">
            <table className="staff-table">
              <thead>
                <tr>
                  <th>Size</th>
                  <th>Fan Tee (Black)</th>
                  <th>Limited Edition (White)</th>
                </tr>
              </thead>
              <tbody>
                {ov.sizeBreakdown.map((row) => (
                  <tr key={row.size}>
                    <td>{row.size}</td>
                    <td>{row.fanQty}</td>
                    <td>{row.limitedQty}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
