import { tx, q, one } from '@/lib/db';
import { Session } from '@/lib/auth';
import { bad, notFound } from '@/lib/errors';
import { money, int, oneOf, text } from '@/lib/validate';

export const METHODS = ['naqd', 'karta', 'click', 'payme'] as const;

export async function createPayment(s: Session, i: any) {
  const sid = int(i.student_id, "O'quvchi")!;
  return tx(async (c) => {
    if (!(await one('SELECT 1 FROM students WHERE id=$1', [sid], c))) throw notFound("O'quvchi topilmadi");
    const p = await one(`INSERT INTO payments(student_id,amount,method,note,created_by) VALUES($1,$2,$3,$4,$5) RETURNING *`,
      [sid, money(i.amount, "To'lov summasi"), oneOf(i.method || 'naqd', METHODS, "To'lov usuli"),
       text(i.note, 'Izoh', { required: false, max: 300 }), s.id], c);
    await q(`INSERT INTO transactions(student_id,kind,amount,payment_id) VALUES($1,'payment',$2,$3)`,
      [sid, p.amount, p.id], c);
    return p;
  });
}

// To'lovni o'chirmaymiz: bekor qilamiz va daftarga teskari yozuv tushadi.
export async function voidPayment(s: Session, id: number) {
  return tx(async (c) => {
    const p = await one('SELECT * FROM payments WHERE id=$1 FOR UPDATE', [id], c);
    if (!p) throw notFound("To'lov topilmadi");
    if (p.voided_at) throw bad("To'lov allaqachon bekor qilingan");
    await q('UPDATE payments SET voided_at=now(), voided_by=$2 WHERE id=$1', [id, s.id], c);
    await q(`INSERT INTO transactions(student_id,kind,amount,payment_id) VALUES($1,'payment_void',$2,$3)`,
      [p.student_id, -p.amount, id], c);
  });
}

export const listPayments = (f: { studentId?: number | null; limit?: number } = {}) =>
  q(`SELECT p.*, s.full_name student_name, u.full_name created_by_name
     FROM payments p JOIN students s ON s.id=p.student_id LEFT JOIN users u ON u.id=p.created_by
     WHERE ($1::int IS NULL OR p.student_id=$1) ORDER BY p.created_at DESC LIMIT $2`,
    [f.studentId ?? null, Math.min(f.limit ?? 200, 500)]);
