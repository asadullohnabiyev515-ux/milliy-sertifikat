import { requireUser } from '@/lib/auth';
import Nav from '@/components/Nav';
import { logout } from '../actions';

export default async function Panel({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  return (
    <div className="shell">
      <Nav manager={u.role === 'manager'} name={u.name} logout={logout} />
      <div className="content"><main>{children}</main></div>
    </div>
  );
}
