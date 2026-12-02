'use client';
import { useState } from 'react';

type S = { id: number; full_name: string; status: 'present' | 'absent' | null; balance: string };
const fmt = (n: number) => new Intl.NumberFormat('ru-RU').format(Math.round(n)).replace(/ /g, ' ') + " so'm";

export default function AttendanceForm({ students, price, action, groupId, date, to }: {
  students: S[]; price: number; action: (f: FormData) => Promise<void>; groupId: number; date: string; to: string;
}) {
  const [m, setM] = useState<Record<number, string | null>>(Object.fromEntries(students.map(s => [s.id, s.status])));
  const present = Object.values(m).filter(v => v === 'present').length;
  const absent = Object.values(m).filter(v => v === 'absent').length;
  return (
    <form action={action}>
      <input type="hidden" name="group_id" value={groupId} /><input type="hidden" name="date" value={date} />
      <input type="hidden" name="_to" value={to} />
      <div className="row between" style={{ marginBottom: 12 }}>
        <span className="muted small">Kelgan o‘quvchidan <b>{fmt(price)}</b> yechiladi</span>
        <button type="button" className="ghost sm"
          onClick={() => setM(Object.fromEntries(students.map(s => [s.id, 'present'])))}>Hammasi keldi</button>
      </div>
      <div className="att-list">
        {students.map(s => {
          const after = Number(s.balance) - (m[s.id] === 'present' && s.status !== 'present' ? price : 0)
                      + (m[s.id] !== 'present' && s.status === 'present' ? price : 0);
          return (
            <div className="att-row" key={s.id}>
              <div className="nm"><b>{s.full_name}</b>
                <span className={'small ' + (after < 0 ? 'neg' : 'muted')}>Balans: {fmt(after)}</span></div>
              <div className="seg">
                <input type="radio" id={`p${s.id}`} name={`s_${s.id}`} value="present" checked={m[s.id] === 'present'}
                  onChange={() => setM({ ...m, [s.id]: 'present' })} />
                <label className="p" htmlFor={`p${s.id}`}>Keldi</label>
                <input type="radio" id={`a${s.id}`} name={`s_${s.id}`} value="absent" checked={m[s.id] === 'absent'}
                  onChange={() => setM({ ...m, [s.id]: 'absent' })} />
                <label className="a" htmlFor={`a${s.id}`}>Kelmadi</label>
              </div>
            </div>);
        })}
      </div>
      <div className="att-bar">
        <div className="sum">Keldi: <b className="pos">{present}</b> · Kelmadi: <b className="neg">{absent}</b> · Belgilanmagan: <b>{students.length - present - absent}</b></div>
        <button>Davomatni saqlash</button>
      </div>
    </form>
  );
}
