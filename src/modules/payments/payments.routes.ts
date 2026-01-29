import { Router, Request, Response } from 'express';
import { PaymentService, PaymentQueryOptions } from './payments.service';
import {
  createZodPaymentSchema,
  updateZodPaymentSchema,
} from './payments.model';
import Respond from '@/lib/respond';
import APIError from '@/lib/errors/APIError';
import logger from '@/configs/logger';

const router = Router();
const paymentService = new PaymentService();

/** Normalize route param to string (Express types can be string | string[]). */
const paramStr = (v: string | string[] | undefined): string =>
  Array.isArray(v) ? (v[0] ?? '') : (v ?? '');

// Create a new payment
router.post('/', async (req: Request, res: Response) => {
  try {
    const validatedData = createZodPaymentSchema.parse(req.body);
    const userRole = req.user?.rahatRole || req.user?.role || 'user';

    const newPayment = await paymentService.createPayment(
      validatedData,
      req.user!.id,
      userRole
    );

    Respond(
      res,
      {
        message: 'Payment created successfully',
        data: newPayment,
      },
      201
    );
  } catch (error) {
    if (error instanceof APIError) {
      Respond(res, error.serializeError(), error.statusCode);
    } else {
      logger.error('Error creating payment:', error);
      Respond(
        res,
        {
          message: 'Failed to create payment',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        500
      );
    }
  }
});

// Get all payments with filtering and pagination
router.get('/', async (req: Request, res: Response) => {
  try {
    const {
      status,
      processedBy,
      minAmount,
      maxAmount,
      startDate,
      endDate,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const options: PaymentQueryOptions = {
      status: status as string,
      processedBy: processedBy as string,
      minAmount: minAmount ? parseFloat(minAmount as string) : undefined,
      maxAmount: maxAmount ? parseFloat(maxAmount as string) : undefined,
      startDate: startDate ? new Date(startDate as string) : undefined,
      endDate: endDate ? new Date(endDate as string) : undefined,
      page: parseInt(page as string),
      limit: parseInt(limit as string),
      sortBy: sortBy as string,
      sortOrder: sortOrder as 'asc' | 'desc',
    };

    const userRole = req.user?.rahatRole || req.user?.role || 'user';
    const payments = await paymentService.getPayments(
      options,
      req.user!.id,
      userRole
    );

    Respond(
      res,
      {
        message: 'Payments fetched successfully',
        data: payments,
      },
      200
    );
  } catch (error) {
    if (error instanceof APIError) {
      Respond(res, error.serializeError(), error.statusCode);
    } else {
      logger.error('Error getting payments:', error);
      Respond(
        res,
        {
          message: 'Failed to fetch payments',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        500
      );
    }
  }
});

// Get payments by current user
router.get('/my-payments', async (req: Request, res: Response) => {
  try {
    const {
      status,
      minAmount,
      maxAmount,
      startDate,
      endDate,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const options: PaymentQueryOptions = {
      status: status as string,
      minAmount: minAmount ? parseFloat(minAmount as string) : undefined,
      maxAmount: maxAmount ? parseFloat(maxAmount as string) : undefined,
      startDate: startDate ? new Date(startDate as string) : undefined,
      endDate: endDate ? new Date(endDate as string) : undefined,
      page: parseInt(page as string),
      limit: parseInt(limit as string),
      sortBy: sortBy as string,
      sortOrder: sortOrder as 'asc' | 'desc',
    };

    const userRole = req.user?.rahatRole || req.user?.role || 'user';
    const payments = await paymentService.getPaymentsByUser(
      req.user!.id,
      userRole,
      options
    );

    Respond(
      res,
      {
        message: 'User payments fetched successfully',
        data: payments,
      },
      200
    );
  } catch (error) {
    if (error instanceof APIError) {
      Respond(res, error.serializeError(), error.statusCode);
    } else {
      logger.error('Error getting user payments:', error);
      Respond(
        res,
        {
          message: 'Failed to fetch user payments',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        500
      );
    }
  }
});

// Get payment by ID
router.get('/:paymentId', async (req: Request, res: Response) => {
  try {
    const paymentId = paramStr(req.params.paymentId);
    const userRole = req.user?.rahatRole || req.user?.role || 'user';

    const payment = await paymentService.getPaymentById(
      paymentId,
      req.user!.id,
      userRole
    );

    Respond(
      res,
      {
        message: 'Payment fetched successfully',
        data: payment,
      },
      200
    );
  } catch (error) {
    if (error instanceof APIError) {
      Respond(res, error.serializeError(), error.statusCode);
    } else {
      logger.error('Error getting payment by ID:', error);
      Respond(
        res,
        {
          message: 'Failed to fetch payment',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        500
      );
    }
  }
});

// Update payment
router.put('/:paymentId', async (req: Request, res: Response) => {
  try {
    const paymentId = paramStr(req.params.paymentId);
    const validatedData = updateZodPaymentSchema.parse(req.body);
    const userRole = req.user?.rahatRole || req.user?.role || 'user';

    const updatedPayment = await paymentService.updatePayment(
      paymentId,
      validatedData,
      req.user!.id,
      userRole
    );

    Respond(
      res,
      {
        message: 'Payment updated successfully',
        data: updatedPayment,
      },
      200
    );
  } catch (error) {
    if (error instanceof APIError) {
      Respond(res, error.serializeError(), error.statusCode);
    } else {
      logger.error('Error updating payment:', error);
      Respond(
        res,
        {
          message: 'Failed to update payment',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        500
      );
    }
  }
});

// Delete payment
router.delete('/:paymentId', async (req: Request, res: Response) => {
  try {
    const paymentId = paramStr(req.params.paymentId);
    const userRole = req.user?.rahatRole || req.user?.role || 'user';

    await paymentService.deletePayment(paymentId, req.user!.id, userRole);

    Respond(
      res,
      {
        message: 'Payment deleted successfully',
      },
      200
    );
  } catch (error) {
    if (error instanceof APIError) {
      Respond(res, error.serializeError(), error.statusCode);
    } else {
      logger.error('Error deleting payment:', error);
      Respond(
        res,
        {
          message: 'Failed to delete payment',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        500
      );
    }
  }
});

// Update payment status
router.patch('/:paymentId/status', async (req: Request, res: Response) => {
  try {
    const paymentId = paramStr(req.params.paymentId);
    const { status, remark } = req.body;

    if (!status) {
      throw new APIError({
        STATUS: 400,
        TITLE: 'Missing Status',
        MESSAGE: 'Payment status is required',
      });
    }

    // Validate status
    const validStatuses = ['completed', 'pending', 'failed'];
    if (!validStatuses.includes(status)) {
      throw new APIError({
        STATUS: 400,
        TITLE: 'Invalid Status',
        MESSAGE: `Status must be one of: ${validStatuses.join(', ')}`,
      });
    }

    const userRole = req.user?.rahatRole || req.user?.role || 'user';

    const updatedPayment = await paymentService.updatePaymentStatus(
      paymentId,
      status,
      req.user!.id,
      userRole,
      remark
    );

    Respond(
      res,
      {
        message: 'Payment status updated successfully',
        data: updatedPayment,
      },
      200
    );
  } catch (error) {
    if (error instanceof APIError) {
      Respond(res, error.serializeError(), error.statusCode);
    } else {
      logger.error('Error updating payment status:', error);
      Respond(
        res,
        {
          message: 'Failed to update payment status',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        500
      );
    }
  }
});

// Bulk update payment statuses
router.patch('/bulk/status', async (req: Request, res: Response) => {
  try {
    const { paymentIds, status, remark } = req.body;

    if (!paymentIds || !Array.isArray(paymentIds) || paymentIds.length === 0) {
      throw new APIError({
        STATUS: 400,
        TITLE: 'Missing Payment IDs',
        MESSAGE: 'paymentIds array is required and must not be empty',
      });
    }

    if (!status) {
      throw new APIError({
        STATUS: 400,
        TITLE: 'Missing Status',
        MESSAGE: 'Payment status is required',
      });
    }

    // Validate status
    const validStatuses = ['completed', 'pending', 'failed'];
    if (!validStatuses.includes(status)) {
      throw new APIError({
        STATUS: 400,
        TITLE: 'Invalid Status',
        MESSAGE: `Status must be one of: ${validStatuses.join(', ')}`,
      });
    }

    const userRole = req.user?.rahatRole || req.user?.role || 'user';

    const result = await paymentService.bulkUpdatePaymentStatuses(
      paymentIds,
      status,
      req.user!.id,
      userRole,
      remark
    );

    Respond(
      res,
      {
        message: `Bulk payment status update completed. ${result.success} successful, ${result.failed} failed.`,
        data: result,
      },
      200
    );
  } catch (error) {
    if (error instanceof APIError) {
      Respond(res, error.serializeError(), error.statusCode);
    } else {
      logger.error('Error in bulk payment status update:', error);
      Respond(
        res,
        {
          message: 'Failed to perform bulk payment status update',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        500
      );
    }
  }
});

// Search payments
router.get('/search/:searchTerm', async (req: Request, res: Response) => {
  try {
    const searchTerm = paramStr(req.params.searchTerm);
    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const options: PaymentQueryOptions = {
      page: parseInt(page as string),
      limit: parseInt(limit as string),
      sortBy: sortBy as string,
      sortOrder: sortOrder as 'asc' | 'desc',
    };

    const userRole = req.user?.rahatRole || req.user?.role || 'user';

    const payments = await paymentService.searchPayments(
      searchTerm,
      req.user!.id,
      userRole,
      options
    );

    Respond(
      res,
      {
        message: 'Payments search completed successfully',
        data: payments,
      },
      200
    );
  } catch (error) {
    if (error instanceof APIError) {
      Respond(res, error.serializeError(), error.statusCode);
    } else {
      logger.error('Error searching payments:', error);
      Respond(
        res,
        {
          message: 'Failed to search payments',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        500
      );
    }
  }
});

// Get payment statistics
router.get('/stats/overview', async (req: Request, res: Response) => {
  try {
    const userRole = req.user?.rahatRole || req.user?.role || 'user';

    const stats = await paymentService.getPaymentStatistics(
      req.user!.id,
      userRole
    );

    Respond(
      res,
      {
        message: 'Payment statistics fetched successfully',
        data: stats,
      },
      200
    );
  } catch (error) {
    if (error instanceof APIError) {
      Respond(res, error.serializeError(), error.statusCode);
    } else {
      logger.error('Error getting payment statistics:', error);
      Respond(
        res,
        {
          message: 'Failed to fetch payment statistics',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        500
      );
    }
  }
});

// Get payment status options
router.get('/status/options', async (req: Request, res: Response) => {
  try {
    const statusOptions = [
      {
        value: 'completed',
        label: 'Completed',
        description: 'Payment has been successfully processed',
        color: 'green',
      },
      {
        value: 'pending',
        label: 'Pending',
        description: 'Payment is waiting to be processed',
        color: 'yellow',
      },
      {
        value: 'failed',
        label: 'Failed',
        description: 'Payment processing failed',
        color: 'red',
      },
    ];

    Respond(
      res,
      {
        message: 'Payment status options fetched successfully',
        data: statusOptions,
      },
      200
    );
  } catch (error) {
    logger.error('Error getting payment status options:', error);
    Respond(
      res,
      {
        message: 'Failed to fetch payment status options',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      500
    );
  }
});

// Export payments (CSV format)
router.get('/export/csv', async (req: Request, res: Response) => {
  try {
    const { status, processedBy, minAmount, maxAmount, startDate, endDate } =
      req.query;

    const options: PaymentQueryOptions = {
      status: status as string,
      processedBy: processedBy as string,
      minAmount: minAmount ? parseFloat(minAmount as string) : undefined,
      maxAmount: maxAmount ? parseFloat(maxAmount as string) : undefined,
      startDate: startDate ? new Date(startDate as string) : undefined,
      endDate: endDate ? new Date(endDate as string) : undefined,
      page: 1,
      limit: 10000, // Large limit for export
      sortBy: 'createdAt',
      sortOrder: 'desc',
    };

    const userRole = req.user?.rahatRole || req.user?.role || 'user';
    const payments = await paymentService.getPayments(
      options,
      req.user!.id,
      userRole
    );

    // Generate CSV content
    const csvHeaders = 'ID,Status,Amount,Remark,Processed By,Processed Date\n';
    const csvRows = payments.docs
      .map(
        (payment) =>
          `${payment.id},${payment.status},${payment.amount},${payment.remark},${payment.processedBy},${payment.createdAt}`
      )
      .join('\n');

    const csvContent = csvHeaders + csvRows;

    // Set headers for CSV download
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="payments-export.csv"'
    );
    res.setHeader('Content-Length', Buffer.byteLength(csvContent));

    Respond(
      res,
      {
        message: 'Payments exported successfully',
        data: csvContent,
      },
      200
    );
  } catch (error) {
    if (error instanceof APIError) {
      Respond(res, error.serializeError(), error.statusCode);
    } else {
      logger.error('Error exporting payments:', error);
      Respond(
        res,
        {
          message: 'Failed to export payments',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        500
      );
    }
  }
});

export default router;
