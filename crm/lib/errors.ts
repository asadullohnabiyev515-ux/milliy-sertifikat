export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export const bad = (m: string) => new HttpError(400, m);
export const forbidden = () => new HttpError(403, "Ruxsat yo'q");
export const notFound = (m = 'Topilmadi') => new HttpError(404, m);
