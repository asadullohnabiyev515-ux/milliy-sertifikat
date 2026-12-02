'use client';
import { useFormState, useFormStatus } from 'react-dom';
import { login } from '../actions';

function Submit() { const { pending } = useFormStatus(); return <button disabled={pending} style={{ width: '100%' }}>{pending ? 'Kutilmoqda…' : 'Kirish'}</button>; }
export default function Login() {
  const [state, action] = useFormState(login, null as { error: string } | null);
  return (
    <div className="login">
      <div className="brand">📚 O‘quv CRM</div>
      <form action={action} className="card">
        {state?.error && <div className="flash err">{state.error}</div>}
        <label>Telefon<input name="phone" inputMode="tel" autoComplete="username" placeholder="90 123 45 67" required /></label><br />
        <label>Parol<input name="password" type="password" autoComplete="current-password" required /></label><br />
        <Submit />
      </form>
    </div>
  );
}
