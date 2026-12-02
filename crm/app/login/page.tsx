'use client';
import { useFormState } from 'react-dom';
import { login } from '../actions';

export default function Login() {
  const [state, action] = useFormState(login, null as { error: string } | null);
  return (
    <form action={action} className="card login">
      <h1>CRM kirish</h1>
      {state?.error && <div className="err">{state.error}</div>}
      <label>Telefon<input name="phone" placeholder="998901234567" required /></label><br />
      <label>Parol<input name="password" type="password" required /></label><br />
      <button>Kirish</button>
    </form>
  );
}
