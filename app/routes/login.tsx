import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ArrowRight, Loader2 } from 'lucide-react';
import type { Route } from './+types/login';
import { seo } from '~/lib/seo';
import { ROLE_LABEL, safeNext } from '~/lib/format';
import { ApiError, demoSwitch, login, loginSecondFactor } from '~/lib/session';
import { useAuthConfig } from '~/lib/authConfig';
import type { Role } from '~/lib/types';
import { AuthShell } from '~/components/AuthShell';
import { Alert, Badge, Button, Field, Input } from '~/components/ui';

export const meta: Route.MetaFunction = () => seo({ title: 'Masuk', path: '/masuk', noindex: true });

export default function Login() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const config = useAuthConfig();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [demoRoleBusy, setDemoRoleBusy] = useState<Role | null>(null);
  const [mfaTicket, setMfaTicket] = useState<string | null>(null);
  const [useRecovery, setUseRecovery] = useState(false);
  const next = safeNext(params.get('next'));

  const fail = (err: unknown) =>
    setError(err instanceof ApiError ? err.message : 'Tidak dapat masuk. Periksa koneksi Anda.');

  const quickDemoLogin = async (role: Role, landingPath: string) => {
    setDemoRoleBusy(role);
    setError(null);
    try {
      await demoSwitch(role);
      navigate(params.get('next') ? next : landingPath, { replace: true });
    } catch (err) {
      fail(err);
    } finally {
      setDemoRoleBusy(null);
    }
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const result = await login(String(form.get('email')), String(form.get('password')));
      if (result.mfaTicket) setMfaTicket(result.mfaTicket);
      else navigate(next, { replace: true });
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const submitCode = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!mfaTicket) return;
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await loginSecondFactor(mfaTicket, String(form.get('code')));
      navigate(next, { replace: true });
    } catch (err) {
      // An expired ticket means starting over from the password step.
      if (err instanceof ApiError && /berakhir/.test(err.message)) setMfaTicket(null);
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  if (mfaTicket) {
    return (
      <AuthShell kicker="Verifikasi dua langkah" title="Masukkan kode" aside={<>Akun ini dilindungi verifikasi dua langkah.</>}>
        <form onSubmit={submitCode} className="space-y-4">
          {error && <Alert tone="danger">{error}</Alert>}
          {useRecovery ? (
            <Field label="Kode pemulihan" htmlFor="code" hint="Format xxxx-xxxx. Setiap kode hanya bisa dipakai sekali.">
              <Input id="code" name="code" key="recovery" autoComplete="off" required autoFocus className="font-mono" />
            </Field>
          ) : (
            <Field label="Kode 6 digit dari aplikasi autentikator" htmlFor="code">
              <Input
                id="code"
                name="code"
                key="totp"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={7}
                required
                autoFocus
                className="font-mono text-lg"
              />
            </Field>
          )}
          <Button type="submit" size="lg" className="w-full" loading={busy}>
            Verifikasi
          </Button>
        </form>
        <div className="mt-6 flex flex-wrap justify-between gap-2 border-t border-line pt-5 text-sm text-muted">
          <button type="button" className="link" onClick={() => setUseRecovery((v) => !v)}>
            {useRecovery ? 'Pakai kode dari aplikasi' : 'Pakai kode pemulihan'}
          </button>
          <button
            type="button"
            className="link"
            onClick={() => {
              setMfaTicket(null);
              setError(null);
            }}
          >
            Kembali
          </button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      kicker={config?.demoMode ? 'Mode Demo' : 'Masuk'}
      title={config?.demoMode ? 'Pilih peran untuk mencoba' : 'Selamat datang kembali'}
      aside={
        config?.demoMode ? (
          <>Masuk satu klik sebagai Super Admin, Editor, Peninjau, atau Kontributor tanpa mengetik kata sandi.</>
        ) : (
          <>Ikuti kasus yang Anda pedulikan. Kami kabari setiap kali ada perkembangan.</>
        )
      }
    >
      {config?.demoMode && config.demoAccounts.length > 0 && (
        <div className="mb-6 space-y-2 border-b border-line pb-6">
          <p className="kicker">Masuk instan</p>
          <div className="grid gap-2">
            {config.demoAccounts.map((acc) => {
              const loading = demoRoleBusy === acc.role;
              return (
                <button
                  key={acc.role}
                  type="button"
                  disabled={busy || demoRoleBusy !== null}
                  onClick={() => quickDemoLogin(acc.role, acc.landingPath)}
                  className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-line bg-alt px-3.5 py-3 text-left transition-colors hover:border-line-strong hover:bg-raised disabled:opacity-60"
                >
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-ink">{acc.name}</span>
                      <Badge tone="neutral">{ROLE_LABEL[acc.role]}</Badge>
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-muted">{acc.description}</span>
                  </span>
                  {loading ? (
                    <Loader2 className="size-4 shrink-0 animate-spin text-muted" />
                  ) : (
                    <ArrowRight className="size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
                  )}
                </button>
              );
            })}
          </div>
          <p className="pt-1 text-xs text-muted">Atau masuk manual dengan email dan kata sandi di bawah.</p>
        </div>
      )}
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert tone="danger">{error}</Alert>}
        <Field label="Email" htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" required autoFocus />
        </Field>
        <Field label="Kata sandi" htmlFor="password">
          <Input id="password" name="password" type="password" autoComplete="current-password" required />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={busy}>
          Masuk
        </Button>
      </form>
      {config?.registrationOpen !== false && (
        <p className="mt-6 border-t border-line pt-5 text-center text-sm text-muted">
          Belum punya akun?{' '}
          <Link to={`/daftar${params.get('next') ? `?next=${encodeURIComponent(next)}` : ''}`} className="link font-medium text-ink">
            Daftar sebagai kontributor
          </Link>
        </p>
      )}
    </AuthShell>
  );
}
