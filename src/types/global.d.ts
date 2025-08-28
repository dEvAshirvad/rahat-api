import { Session, User } from 'better-auth';

declare global {
  namespace Express {
    interface Request {
      session?: Session;
      user?: User & {
        rahatRole: RahatRole;
        role: string;
        jurisdiction: string;
      };
    }
  }
}
export interface QueryOptions {
  page: number;
  limit: number;
  sort?: string;
}

export type RahatRole =
  | 'collector'
  | 'additional-collector'
  | 'oic'
  | 'rahat-shakha'
  | 'sdm'
  | 'tehsildar'
  | 'thana-incharge';

export interface PaginatedResult<T> {
  docs: T[];
  totalDocs: number;
  limit: number;
  totalPages: number;
  page: number;
  nextPage: boolean;
  prevPage: boolean;
}
