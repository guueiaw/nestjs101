import { JwtPayload } from 'jsonwebtoken';

export type JwtUserPayload = JwtPayload & {
  sub: string;
  email: string;
  role: string;
};

export function isJwtUserPayload(payload: unknown): payload is JwtUserPayload {
  if (typeof payload !== 'object' || payload === null) {
    return false;
  }

  const candidate = payload as JwtPayload;

  return (
    typeof candidate.sub === 'string' &&
    typeof candidate.email === 'string' &&
    typeof candidate.role === 'string'
  );
}
