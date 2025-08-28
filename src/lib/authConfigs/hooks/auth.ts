import { APIError } from 'better-auth/api';
import { BetterAuthOptions } from 'better-auth';
import { RahatRole } from '@/types/global';

export const rahatRoles = [
  'collector',
  'additional-collector',
  'oic',
  'rahat-shakha',
  'sdm',
  'tehsildar',
  'thana-incharge',
] as const;

export const authHooks: BetterAuthOptions['hooks'] = {};

export const authDbHooks: BetterAuthOptions['databaseHooks'] = {
  user: {
    create: {
      before: async (user, context) => {
        // Rahat Role is an enum of collector, additional-collector, oic, rahat-shakha, sdm, tehsildar, thana-incharge
        // and collector cannot be added

        if (user.rahatRole === 'collector') {
          throw new APIError('BAD_REQUEST', {
            message: 'Collector cannot be added',
            code: 'COLLECTOR_CANNOT_BE_ADDED',
            cause: 'COLLECTOR_CANNOT_BE_ADDED',
          });
        }

        // if rahatRole is not in the enum, throw an error
        if (!rahatRoles.includes(user.rahatRole as RahatRole)) {
          throw new APIError('BAD_REQUEST', {
            message:
              'Invalid rahatRole its should be one of the following: ' +
              rahatRoles.join(', '),
            code: 'INVALID_RAHAT_ROLE',
            cause: 'INVALID_RAHAT_ROLE',
          });
        }
      },
    },
  },
};
