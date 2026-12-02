export default function Flash({ sp }: { sp?: { e?: string; ok?: string } }) {
  if (sp?.e) return <div className="flash err">{sp.e}</div>;
  if (sp?.ok) return <div className="flash okk">{sp.ok}</div>;
  return null;
}
