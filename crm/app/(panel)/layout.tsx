import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { logout } from '../actions';

export default async function Panel({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  const m = u.role === 'manager';
  return (
    <div className="shell">
      <nav className="side">
        <h2>📚 O‘quv CRM</h2>
        {m && <Link href="/">Bosh sahifa</Link>}
        {m && <Link href="/teachers">Ustozlar</Link>}
        {m && <Link href="/groups">Guruhlar</Link>}
        {m && <Link href="/students">O‘quvchilar</Link>}
        {m && <Link href="/payments">To‘lovlar</Link>}
        <Link href="/attendance">Davomat</Link>
        <div className="who">{u.name} ({m ? 'menejer' : 'ustoz'})</div>
        <form action={logout}><button className="ghost">Chiqish</button></form>
      </nav>
      <main>{children}</main>
    </div>
  );
}
