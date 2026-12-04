import { useState, type FormEvent } from 'react';
import { Logo } from '../components/Logo';
import { ThemePicker } from '../components/ThemePicker';
import { btnGo } from '../components/ui';
import { USE_MOCK } from '../lib/api';
import { useSocial } from '../store/social';

/* Tela de entrar: sem conta o site não mostra nada (e o Apps Script não lista nada). */

const input =
  'h-12 w-full rounded-md border-2 border-edge bg-ink px-3 text-base outline-none transition placeholder:text-muted focus:bg-ink-2';

export function LoginScreen() {
  const login = useSocial((s) => s.login);
  const [nick, setNick] = useState('');
  const [pin, setPin] = useState('');
  const [convite, setConvite] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [novo, setNovo] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    const m = await login(nick, pin, novo ? convite : '');
    setBusy(false);
    setErr(m);
    // apelido que não existe e o script pede convite: abre o campo sozinho
    if (/convite/i.test(m)) setNovo(true);
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <div className="gutter flex h-[68px] items-center justify-between border-b-4 border-edge">
        <Logo />
        <ThemePicker />
      </div>
      <main className="gutter flex flex-1 items-center justify-center py-10">
        <form onSubmit={submit} className="w-full max-w-sm animate-rise">
          <h1 className="display text-[clamp(44px,12vw,72px)]">{novo ? 'Criar conta' : 'Entrar'}</h1>
          <p className="mt-2 mb-6 text-sm leading-relaxed text-muted">
            {novo
              ? 'Escolha um apelido e uma senha de 4 a 8 números. É ela que você vai usar pra entrar nos outros aparelhos.'
              : 'A Arcádia é só pra galera. Entre com seu apelido e sua senha de números.'}
            {USE_MOCK && ' (Dados de exemplo: senha 1234.)'}
          </p>

          <div className="space-y-3">
            <label className="block">
              <span className="mb-1 block text-xs font-bold tracking-wide text-muted uppercase">Apelido</span>
              <input className={input} value={nick} onChange={(e) => setNick(e.target.value)} maxLength={20} autoComplete="username" autoFocus required />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-bold tracking-wide text-muted uppercase">Senha (4 a 8 números)</span>
              <input
                className={input + ' font-mono tracking-[.4em]'}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
                type="password"
                inputMode="numeric"
                autoComplete={novo ? 'new-password' : 'current-password'}
                minLength={4}
                required
              />
            </label>
            {novo && (
              <label className="block">
                <span className="mb-1 block text-xs font-bold tracking-wide text-muted uppercase">Código de convite</span>
                <input className={input} value={convite} onChange={(e) => setConvite(e.target.value)} placeholder="Peça pra quem te chamou" autoComplete="off" />
              </label>
            )}
          </div>

          {err && (
            <p role="alert" className="mt-4 text-sm font-semibold text-tag">
              {err}
            </p>
          )}

          <button className={btnGo + ' mt-6 h-12 w-full text-base'} disabled={busy || nick.trim().length < 2 || pin.length < 4}>
            {busy ? 'Um instante…' : novo ? 'Criar conta' : 'Entrar'}
          </button>
          <button
            type="button"
            onClick={() => {
              setNovo((v) => !v);
              setErr('');
            }}
            className="mt-4 w-full text-center text-sm font-semibold text-muted underline-offset-4 hover:text-fg hover:underline"
          >
            {novo ? 'Já tenho conta' : 'Primeira vez? Criar conta'}
          </button>
        </form>
      </main>
    </div>
  );
}
