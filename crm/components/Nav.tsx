'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const items = [
  { href: '/', t: '🏠 Bosh sahifa', m: true },
  { href: '/attendance', t: '✅ Davomat' },
  { href: '/students', t: "🎓 O'quvchilar", m: true },
  { href: '/groups', t: '👥 Guruhlar' },
  { href: '/teachers', t: '👨‍🏫 Ustozlar', m: true },
  { href: '/payments', t: "💳 To'lovlar", m: true },
];
export default function Nav({ manager, name, logout }: { manager: boolean; name: string; logout: () => Promise<void> }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => { document.body.classList.toggle('menu', open); }, [open]);
  const list = items.filter(i => manager || !i.m);
  return (<>
    <header className="top"><button onClick={() => setOpen(true)} aria-label="Menyu">☰</button><b>O‘quv CRM</b></header>
    <div className="scrim" onClick={() => setOpen(false)} />
    <aside className="side">
      <div className="brand">📚 O‘quv CRM</div>
      <nav>{list.map(i => (
        <Link key={i.href} href={i.href} className={(i.href === '/' ? path === '/' : path.startsWith(i.href)) ? 'on' : ''}>{i.t}</Link>
      ))}</nav>
      <div className="foot"><div className="who">{name} · {manager ? 'menejer' : 'ustoz'}</div>
        <form action={logout}><button className="ghost sm">Chiqish</button></form></div>
    </aside>
  </>);
}
