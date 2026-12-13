import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useRevalidator } from 'react-router';
import {
  ArrowUpRight,
  BarChart3,
  Bell,
  Check,
  ChevronUp,
  Code2,
  Compass,
  Database,
  FileSearch,
  Inbox,
  LayoutGrid,
  Loader2,
  MessageSquareWarning,
  RotateCcw,
  Shield,
  UserCheck,
  UserX,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useAuthConfig } from '~/lib/authConfig';
import { ROLE_LABEL, cx, isStaff } from '~/lib/format';
import { ApiError, demoReset, demoSwitch, logout, useSession } from '~/lib/session';
import type { Role } from '~/lib/types';
import { Badge, useToast } from './ui';

type Tab = 'roles' | 'preview';

interface PreviewScenario {
  id: string;
  title: string;
  description: string;
  to: string;
  role: Role | 'GUEST';
  roleLabel: string;
  icon: LucideIcon;
}

const PREVIEW_SCENARIOS: PreviewScenario[] = [
  {
    id: 'home',
    title: 'Beranda & Posisi 5 Tahap',
    description: 'Ringkasan kasus hukum nyata, distribusi 5 tahap, dan kasus aktif terlama.',
    to: '/',
    role: 'GUEST',
    roleLabel: 'Publik',
    icon: LayoutGrid,
  },
  {
    id: 'case-detail',
    title: 'Linimasa & Sumber Berita Asli',
    description: 'Buka detail perkara Timah (Harvey Moeis) lengkap dengan tautan berita terverifikasi.',
    to: '/kasus/korupsi-tata-niaga-komoditas-timah-pt-timah-tbk',
    role: 'GUEST',
    roleLabel: 'Publik',
    icon: FileSearch,
  },
  {
    id: 'trends',
    title: 'Analisis Tren Durasi Proses',
    description: 'Bandingkan median durasi penyidikan sampai putusan per instansi dan kategori.',
    to: '/tren',
    role: 'GUEST',
    roleLabel: 'Publik',
    icon: BarChart3,
  },
  {
    id: 'contributor',
    title: 'Notifikasi & Akun Kontributor',
    description: 'Otomatis masuk sebagai Kontributor untuk cek notifikasi dan kirim bukti baru.',
    to: '/akun/notifikasi',
    role: 'CONTRIBUTOR',
    roleLabel: 'Kontributor',
    icon: Bell,
  },
  {
    id: 'moderation',
    title: 'Antrean Moderasi Redaksi',
    description: 'Otomatis masuk sebagai Editor untuk menyetujui atau menolak kiriman publik.',
    to: '/redaksi/moderasi',
    role: 'EDITOR',
    roleLabel: 'Editor',
    icon: Inbox,
  },
  {
    id: 'corrections',
    title: 'Hak Jawab & Koreksi Publik',
    description: 'Tinjau permintaan koreksi dari peneliti/publik dan catat tanggapan redaksi.',
    to: '/redaksi/koreksi',
    role: 'EDITOR',
    roleLabel: 'Editor',
    icon: MessageSquareWarning,
  },
  {
    id: 'users',
    title: 'Manajemen Pengguna & Audit',
    description: 'Otomatis masuk sebagai Super Admin untuk atur peran, kunci akun, dan cek log.',
    to: '/redaksi/pengguna',
    role: 'SUPER_ADMIN',
    roleLabel: 'Super Admin',
    icon: Shield,
  },
  {
    id: 'embed',
    title: 'Preview Widget Tanam (Embed)',
    description: 'Lihat widget linimasa yang siap ditanam di media atau artikel lain.',
    to: '/tanam',
    role: 'GUEST',
    roleLabel: 'Publik',
    icon: Code2,
  },
  {
    id: 'data',
    title: 'Data Terbuka & Ekspor CSV/JSON',
    description: 'Unduh dataset terbuka dan akses spesifikasi OpenAPI publik.',
    to: '/data',
    role: 'GUEST',
    roleLabel: 'Publik',
    icon: Database,
  },
];

export function DemoControls() {
  const config = useAuthConfig();
  const { user, status } = useSession();
  const location = useLocation();
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const push = useToast();

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('roles');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmReset(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  if (!config?.demoMode) return null;

  const activeLabel = status === 'authenticated' && user ? ROLE_LABEL[user.role] : 'Tamu';

  const handleSwitchRole = async (target: Role | 'GUEST', destination?: string) => {
    setBusyKey(target);
    try {
      if (target === 'GUEST') {
        if (user) await logout();
        push('Beralih ke mode Tamu (tanpa login).');
        if (destination) {
          navigate(destination);
        } else if (location.pathname.startsWith('/redaksi') || location.pathname.startsWith('/akun')) {
          navigate('/');
        } else {
          revalidator.revalidate();
        }
        return;
      }

      const switched = await demoSwitch(target);
      push(`Aktif sebagai ${switched.name} (${ROLE_LABEL[switched.role]}).`);

      if (destination) {
        navigate(destination);
        return;
      }

      const acc = config.demoAccounts.find((a) => a.role === target);
      if (location.pathname === '/masuk' || location.pathname === '/daftar') {
        navigate(acc?.landingPath || '/');
      } else if (location.pathname.startsWith('/redaksi/pengguna') && target !== 'SUPER_ADMIN') {
        navigate(isStaff(target) ? '/redaksi' : '/akun');
      } else if (location.pathname.startsWith('/redaksi') && !isStaff(target)) {
        navigate('/akun');
      } else {
        revalidator.revalidate();
      }
    } catch (err) {
      push(err instanceof ApiError ? err.message : 'Gagal berpindah peran demo.', 'danger');
    } finally {
      setBusyKey(null);
    }
  };

  const handlePreview = async (scenario: PreviewScenario) => {
    setBusyKey(`preview:${scenario.id}`);
    try {
      if (scenario.role !== 'GUEST' && user?.role !== scenario.role) {
        const switched = await demoSwitch(scenario.role);
        push(`Preview dibuka sebagai ${switched.name} (${ROLE_LABEL[switched.role]}).`);
      }
      setOpen(false);
      navigate(scenario.to);
      revalidator.revalidate();
    } catch (err) {
      push(err instanceof ApiError ? err.message : 'Gagal membuka preview fitur.', 'danger');
    } finally {
      setBusyKey(null);
    }
  };

  const handleReset = async () => {
    setBusyKey('reset');
    try {
      const res = await demoReset();
      setConfirmReset(false);
      push(`Data demo dikembalikan (${res.cases} kasus nyata siap dicoba).`);
      revalidator.revalidate();
    } catch (err) {
      push(err instanceof ApiError ? err.message : 'Gagal mereset data demo.', 'danger');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2.5">
      {open && (
        <section
          aria-label="Panel Kontrol Mode Demo"
          className="flex max-h-[min(82dvh,640px)] w-[min(420px,calc(100vw-2rem))] animate-rise flex-col overflow-hidden rounded-3xl border border-line bg-raised shadow-pop"
        >
          {/* Top bar */}
          <div className="flex items-start justify-between gap-3 border-b border-line bg-alt px-5 py-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="size-2 shrink-0 rounded-full bg-ember" aria-hidden />
                <p className="text-sm font-semibold text-ink">Mode Demo Interaktif</p>
                {config.productionUrl && (
                  <a
                    href={config.productionUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 rounded-md border border-line bg-raised px-1.5 py-0.5 text-[11px] font-medium text-muted transition-colors hover:border-line-strong hover:text-ink"
                  >
                    Produksi <ArrowUpRight className="size-3" />
                  </a>
                )}
              </div>
              <p className="mt-1 truncate text-xs text-muted">
                {user ? (
                  <>
                    Aktif: <span className="font-medium text-ink">{user.name}</span> ({ROLE_LABEL[user.role]})
                  </>
                ) : (
                  'Aktif sebagai Tamu (pengunjung publik)'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="grid size-8 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-ink/[0.06] hover:text-ink"
              aria-label="Tutup panel demo"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Tabs */}
          <div className="border-b border-line px-4 py-2.5">
            <div role="tablist" aria-label="Menu Mode Demo" className="grid grid-cols-2 gap-1 rounded-xl bg-ink/[0.05] p-1">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'roles'}
                onClick={() => setTab('roles')}
                className={cx(
                  'flex h-8 items-center justify-center gap-1.5 rounded-lg text-[13px] font-medium transition-colors',
                  tab === 'roles' ? 'bg-raised text-ink shadow-card' : 'text-muted hover:text-ink',
                )}
              >
                <Users className="size-3.5" /> Ganti Peran
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'preview'}
                onClick={() => setTab('preview')}
                className={cx(
                  'flex h-8 items-center justify-center gap-1.5 rounded-lg text-[13px] font-medium transition-colors',
                  tab === 'preview' ? 'bg-raised text-ink shadow-card' : 'text-muted hover:text-ink',
                )}
              >
                <Compass className="size-3.5" /> Preview Fitur
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-3">
            {tab === 'roles' ? (
              <div className="space-y-1.5">
                {config.demoAccounts.map((acc) => {
                  const active = user?.role === acc.role && user?.email === acc.email;
                  const loading = busyKey === acc.role;
                  return (
                    <button
                      key={acc.role}
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() => handleSwitchRole(acc.role)}
                      className={cx(
                        'flex w-full items-start gap-3 rounded-2xl border p-3 text-left transition-colors disabled:opacity-60',
                        active
                          ? 'border-ink bg-ink/[0.04]'
                          : 'border-line bg-raised hover:border-line-strong hover:bg-ink/[0.02]',
                      )}
                    >
                      <span
                        className={cx(
                          'mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl text-xs font-semibold',
                          active ? 'bg-ink text-on-ink' : 'bg-sunk text-ink-soft',
                        )}
                      >
                        {loading ? <Loader2 className="size-4 animate-spin" /> : active ? <Check className="size-4" /> : <UserCheck className="size-4" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-semibold text-ink">{acc.name}</span>
                          <Badge tone={active ? 'ember' : 'neutral'} className="shrink-0">
                            {ROLE_LABEL[acc.role]}
                          </Badge>
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-muted">{acc.description}</span>
                        <span className="mt-1 block font-mono text-[11px] text-faint">{acc.email}</span>
                      </span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  disabled={busyKey !== null}
                  onClick={() => handleSwitchRole('GUEST')}
                  className={cx(
                    'flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors disabled:opacity-60',
                    !user ? 'border-ink bg-ink/[0.04]' : 'border-line bg-raised hover:border-line-strong hover:bg-ink/[0.02]',
                  )}
                >
                  <span
                    className={cx(
                      'grid size-8 shrink-0 place-items-center rounded-xl',
                      !user ? 'bg-ink text-on-ink' : 'bg-sunk text-muted',
                    )}
                  >
                    {busyKey === 'GUEST' ? <Loader2 className="size-4 animate-spin" /> : <UserX className="size-4" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink">Tamu (Tanpa Login)</span>
                      {!user && <Badge tone="ember">Aktif</Badge>}
                    </span>
                    <span className="block text-xs text-muted">Lihat tampilan pengunjung publik tanpa sesi akun.</span>
                  </span>
                </button>
              </div>
            ) : (
              <div className="space-y-1.5">
                {PREVIEW_SCENARIOS.map((item) => {
                  const Icon = item.icon;
                  const loading = busyKey === `preview:${item.id}`;
                  const isCurrent = location.pathname === item.to;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() => handlePreview(item)}
                      className={cx(
                        'group flex w-full items-start gap-3 rounded-2xl border p-3 text-left transition-colors disabled:opacity-60',
                        isCurrent ? 'border-line-strong bg-ink/[0.03]' : 'border-line bg-raised hover:border-line-strong hover:bg-ink/[0.02]',
                      )}
                    >
                      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-sunk text-ink-soft group-hover:bg-ink group-hover:text-on-ink">
                        {loading ? <Loader2 className="size-4 animate-spin" /> : <Icon className="size-4" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-medium text-ink">{item.title}</span>
                          <Badge tone={item.role === 'GUEST' ? 'neutral' : 'outline'} className="shrink-0">
                            {item.roleLabel}
                          </Badge>
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-muted">{item.description}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between gap-2 border-t border-line bg-alt px-4 py-3">
            {confirmReset ? (
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-xs font-medium text-ember-ink">Kembalikan semua data demo?</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() => setConfirmReset(false)}
                    className="h-7 rounded-lg border border-line bg-raised px-2.5 text-xs font-medium text-muted hover:text-ink"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={handleReset}
                    className="inline-flex h-7 items-center gap-1 rounded-lg bg-ink px-2.5 text-xs font-medium text-on-ink hover:opacity-90 disabled:opacity-60"
                  >
                    {busyKey === 'reset' && <Loader2 className="size-3 animate-spin" />}
                    Ya, reset
                  </button>
                </div>
              </div>
            ) : (
              <>
                <span className="text-[11px] text-muted">Bebas uji coba, terpisah dari produksi</span>
                <button
                  type="button"
                  disabled={busyKey !== null}
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-lg border border-line bg-raised px-2.5 text-xs font-medium text-ink-soft transition-colors hover:border-line-strong hover:text-ink"
                >
                  <RotateCcw className="size-3" /> Reset data
                </button>
              </>
            )}
          </div>
        </section>
      )}

      {/* Compact floating trigger pill */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex h-11 items-center gap-2.5 rounded-full border border-white/15 bg-feature pl-3.5 pr-3 text-sm font-medium text-[#fafafa] shadow-pop transition-transform hover:scale-[1.01] active:scale-[0.99]"
      >
        <span className="size-2 rounded-full bg-ember" aria-hidden />
        <span>Mode Demo</span>
        <span className="rounded-full bg-white/12 px-2 py-0.5 text-xs font-medium text-white/90">{activeLabel}</span>
        <ChevronUp className={cx('size-4 text-white/70 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>
    </div>
  );
}
