import { auth } from '@/lib/auth';
import { Request, Response, NextFunction } from 'express';
import { fromNodeHeaders } from 'better-auth/node';
import { User } from 'better-auth/*';
import { RahatRole } from '@/types/global';

export default async function sessions(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });

  req.session = session?.session;
  req.user = session?.user as User & {
    rahatRole: RahatRole;
    role: string;
    jurisdiction: string;
  };

  next();
}
