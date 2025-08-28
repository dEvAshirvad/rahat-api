import { createRouter } from '@/configs/server.config';
import filesRoutes from './files/files.routes';
import casesRoutes from './cases/cases.routes';
import paymentsRoutes from './payments/payments.routes';
import requireUser from '@/middlewares/requireUser';

const router = createRouter();

router.use('/files/static', filesRoutes);
router.use('/cases', requireUser, casesRoutes);
router.use('/payments', paymentsRoutes);

export default router;
