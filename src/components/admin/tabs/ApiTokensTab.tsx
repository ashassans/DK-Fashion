import { useCallback, useEffect, useState } from 'react';
import { Copy, FileText, KeyRound, Trash2 } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import type {
  AdminActivityLog,
  ApiRequestLog,
  ApiScope,
  ApiTokenRecord,
} from '../../../types/store';

interface ApiTokensTabProps {
  showToast: (text: string, tone?: 'default' | 'success' | 'error') => void;
  initialSubView?: 'tokens' | 'docs';
}

const SCOPE_OPTIONS: ApiScope[] = [
  'products:read',
  'products:write',
  'categories:read',
  'categories:write',
  'uploads:write',
  'orders:read',
  'orders:write',
  'stats:read',
  '*',
];

const DOC_KEYS = [
  { key: 'n8n', label: 'n8n Integration' },
  { key: 'api', label: 'API Docs' },
  { key: 'telegram', label: 'Telegram Bot Guide' },
  { key: 'workflow', label: 'n8n Workflow JSON' },
  { key: 'openapi', label: 'OpenAPI 3.1' },
  { key: 'schema', label: 'PostgreSQL Schema' },
  { key: 'deployment', label: 'Deployment & Env' },
];

export function ApiTokensTab({ showToast, initialSubView = 'tokens' }: ApiTokensTabProps) {
  const [subView, setSubView] = useState<'tokens' | 'logs' | 'docs'>(initialSubView);
  const [tokens, setTokens] = useState<ApiTokenRecord[]>([]);
  const [apiLogs, setApiLogs] = useState<ApiRequestLog[]>([]);
  const [activityLogs, setActivityLogs] = useState<AdminActivityLog[]>([]);
  const [newName, setNewName] = useState('n8n External Bot');
  const [selectedScopes, setSelectedScopes] = useState<ApiScope[]>([
    'products:read',
    'products:write',
    'categories:read',
    'uploads:write',
    'orders:read',
    'stats:read',
  ]);
  const [expiresInDays, setExpiresInDays] = useState('90');
  const [createdPlaintext, setCreatedPlaintext] = useState<string | null>(null);
  const [activeDoc, setActiveDoc] = useState('n8n');
  const [docContent, setDocContent] = useState<{ filename: string; content: string } | null>(null);

  const loadTokensAndLogs = useCallback(async () => {
    const [tokRes, logRes] = await Promise.all([
      apiRequest<ApiTokenRecord[]>('/api/admin/tokens'),
      apiRequest<{ apiRequests: ApiRequestLog[]; adminActivity: AdminActivityLog[] }>('/api/admin/logs'),
    ]);
    if (tokRes.success && tokRes.data) setTokens(tokRes.data);
    if (logRes.success && logRes.data) {
      setApiLogs(logRes.data.apiRequests);
      setActivityLogs(logRes.data.adminActivity);
    }
  }, []);

  useEffect(() => {
    void loadTokensAndLogs();
  }, [loadTokensAndLogs]);

  useEffect(() => {
    setSubView(initialSubView);
  }, [initialSubView]);

  useEffect(() => {
    if (subView !== 'docs') return;
    let active = true;
    const load = async () => {
      const res = await apiRequest<{ filename: string; content: string }>(
        `/api/admin/docs/${activeDoc}`,
      );
      if (!active) return;
      if (res.success && res.data) {
        setDocContent(res.data);
      } else {
        setDocContent({ filename: activeDoc, content: 'Document unavailable.' });
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [subView, activeDoc]);

  const toggleScope = (scope: ApiScope) => {
    setSelectedScopes((curr) =>
      curr.includes(scope) ? curr.filter((s) => s !== scope) : [...curr, scope],
    );
  };

  const handleCreateToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedScopes.length === 0) {
      showToast('Select at least one permission scope.', 'error');
      return;
    }
    const res = await apiRequest<{ token: ApiTokenRecord; plaintext: string }>('/api/admin/tokens', {
      method: 'POST',
      body: JSON.stringify({
        name: newName.trim(),
        scopes: selectedScopes,
        expiresInDays: expiresInDays ? Number(expiresInDays) : null,
      }),
    });
    if (res.success && res.data) {
      setCreatedPlaintext(res.data.plaintext);
      showToast('Token generated. Copy it now before leaving.', 'success');
      await loadTokensAndLogs();
    } else {
      showToast(res.message || 'Could not create token.', 'error');
    }
  };

  const handleRevoke = async (tok: ApiTokenRecord) => {
    const res = await apiRequest(`/api/admin/tokens/${tok.id}`, { method: 'DELETE' });
    if (res.success) {
      showToast(`Revoked "${tok.name}".`, 'success');
      await loadTokensAndLogs();
    } else {
      showToast(res.message || 'Revoke failed.', 'error');
    }
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast('Copied to clipboard.', 'success');
    } catch {
      showToast('Copy failed — please select and copy manually.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            ['tokens', 'Bearer Tokens'],
            ['logs', 'Request & Activity Logs'],
            ['docs', 'n8n & API Docs'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setSubView(k)}
            className={`px-4 py-2 text-[11px] uppercase tracking-[0.1em] border ${
              subView === k
                ? 'bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] border-[#141413] dark:border-[#F2F0EC]'
                : 'bg-white dark:bg-[#171715] border-[#D4CFC7] dark:border-[#34322E]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {subView === 'tokens' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateToken}
            className="lg:col-span-5 bg-white dark:bg-[#171715] border border-[#E3DFD8] dark:border-[#292825] p-6 space-y-4 h-fit"
          >
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4" />
              <h2 className="font-editorial text-xl">Generate Bearer Token</h2>
            </div>
            <p className="text-xs text-[#6B645A] dark:text-[#9C968E] leading-relaxed">
              Tokens authenticate external n8n workflows against <code className="font-mono">/api/v1/*</code>. Only the SHA-256 hash is stored in the database.
            </p>

            <label className="block space-y-1">
              <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Label</span>
              <input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Expiry (days)</span>
              <input
                type="number"
                min={1}
                max={365}
                value={expiresInDays}
                onChange={(e) => setExpiresInDays(e.target.value)}
                className="w-full px-3 py-2 text-sm tabular-nums bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
              />
            </label>

            <div className="space-y-2">
              <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Scopes</span>
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                {SCOPE_OPTIONS.map((scope) => (
                  <label key={scope} className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedScopes.includes(scope)}
                      onChange={() => toggleScope(scope)}
                    />
                    <span className="font-mono text-[11px]">{scope}</span>
                  </label>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] text-xs uppercase tracking-[0.12em]"
            >
              Create Token
            </button>

            {createdPlaintext && (
              <div className="p-3.5 border border-[#1F5E3B]/40 bg-[#F0F7F2] dark:bg-[#132418] space-y-2">
                <p className="text-[11px] uppercase tracking-[0.1em] font-medium text-[#1F5E3B] dark:text-[#86EFAC]">
                  Shown once — save in n8n Credentials
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-xs font-mono break-all bg-white/80 dark:bg-black/30 p-2">
                    {createdPlaintext}
                  </code>
                  <button
                    type="button"
                    onClick={() => void copyText(createdPlaintext)}
                    aria-label="Copy token"
                    className="p-2 border border-[#1F5E3B]/40"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </form>

          <div className="lg:col-span-7 bg-white dark:bg-[#171715] border border-[#E3DFD8] dark:border-[#292825] overflow-x-auto">
            <table className="w-full text-sm min-w-[540px]">
              <thead>
                <tr className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A] dark:text-[#9C968E] border-b border-[#E3DFD8] dark:border-[#292825]">
                  <th className="text-left px-5 py-3 font-medium">Token</th>
                  <th className="text-left px-4 py-3 font-medium">Scopes</th>
                  <th className="text-left px-4 py-3 font-medium">Status</th>
                  <th className="text-right px-5 py-3 font-medium">Revoke</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6] dark:divide-[#292825]">
                {tokens.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-10 text-center text-sm text-[#6B645A]">
                      No Bearer tokens issued yet. Generate one to connect external n8n workflows.
                    </td>
                  </tr>
                ) : (
                  tokens.map((tok) => (
                    <tr key={tok.id}>
                      <td className="px-5 py-3">
                        <p className="font-medium">{tok.name}</p>
                        <p className="font-mono text-[11px] text-[#6B645A]">{tok.tokenPrefix}</p>
                      </td>
                      <td className="px-4 py-3 text-[11px] font-mono text-[#5F5A52] dark:text-[#A8A29A] max-w-[200px]">
                        {tok.scopes.join(', ')}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {tok.revokedAt ? (
                          <span className="text-[#B91C1C]">Revoked</span>
                        ) : (
                          <span className="text-[#1F5E3B] dark:text-[#86EFAC]">Active</span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-right">
                        {!tok.revokedAt && (
                          <button
                            type="button"
                            onClick={() => void handleRevoke(tok)}
                            aria-label={`Revoke ${tok.name}`}
                            className="p-1.5 border border-[#D4CFC7] dark:border-[#34322E] hover:text-[#B91C1C]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subView === 'logs' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-[#171715] border border-[#E3DFD8] dark:border-[#292825] overflow-x-auto">
            <div className="px-5 py-3.5 border-b border-[#E3DFD8] dark:border-[#292825]">
              <h3 className="font-editorial text-lg">API Request Logs</h3>
            </div>
            <table className="w-full text-xs">
              <thead>
                <tr className="text-[10px] uppercase tracking-[0.1em] text-[#6B645A] border-b border-[#E3DFD8] dark:border-[#292825]">
                  <th className="text-left px-4 py-2.5">Method</th>
                  <th className="text-left px-3 py-2.5">Path</th>
                  <th className="text-right px-3 py-2.5">Status</th>
                  <th className="text-right px-4 py-2.5">ms</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6] dark:divide-[#292825]">
                {apiLogs.slice(0, 25).map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-2 font-mono">{l.method}</td>
                    <td className="px-3 py-2 font-mono truncate max-w-[180px]">{l.path}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{l.statusCode}</td>
                    <td className="px-4 py-2 text-right tabular-nums text-[#6B645A]">{l.durationMs}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white dark:bg-[#171715] border border-[#E3DFD8] dark:border-[#292825] overflow-x-auto">
            <div className="px-5 py-3.5 border-b border-[#E3DFD8] dark:border-[#292825]">
              <h3 className="font-editorial text-lg">Admin Activity Logs</h3>
            </div>
            <table className="w-full text-xs">
              <thead>
                <tr className="text-[10px] uppercase tracking-[0.1em] text-[#6B645A] border-b border-[#E3DFD8] dark:border-[#292825]">
                  <th className="text-left px-4 py-2.5">Action</th>
                  <th className="text-left px-3 py-2.5">Details</th>
                  <th className="text-right px-4 py-2.5">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6] dark:divide-[#292825]">
                {activityLogs.slice(0, 25).map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-2 font-mono">{a.action}</td>
                    <td className="px-3 py-2 text-[#5F5A52] dark:text-[#A8A29A]">{a.details}</td>
                    <td className="px-4 py-2 text-right tabular-nums text-[#6B645A] whitespace-nowrap">
                      {new Date(a.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subView === 'docs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-3 flex lg:flex-col gap-1.5 overflow-x-auto">
            {DOC_KEYS.map((doc) => (
              <button
                key={doc.key}
                type="button"
                onClick={() => setActiveDoc(doc.key)}
                className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-xs text-left border whitespace-nowrap ${
                  activeDoc === doc.key
                    ? 'bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] border-[#141413]'
                    : 'bg-white dark:bg-[#171715] border-[#E3DFD8] dark:border-[#292825]'
                }`}
              >
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span>{doc.label}</span>
              </button>
            ))}
          </div>

          <div className="lg:col-span-9 bg-white dark:bg-[#171715] border border-[#E3DFD8] dark:border-[#292825] overflow-hidden">
            <div className="px-5 py-3 border-b border-[#E3DFD8] dark:border-[#292825] flex items-center justify-between">
              <span className="font-mono text-xs">{docContent?.filename || 'Loading…'}</span>
              {docContent && (
                <button
                  type="button"
                  onClick={() => void copyText(docContent.content)}
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.08em] hover:opacity-70"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </button>
              )}
            </div>
            <pre className="p-5 text-xs font-mono leading-relaxed overflow-x-auto max-h-[600px] whitespace-pre-wrap text-[#2A2825] dark:text-[#E5E0D7]">
              {docContent?.content || 'Loading documentation…'}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
