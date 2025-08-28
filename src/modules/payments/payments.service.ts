import {
  PaymentModel,
  Payment,
  CreatePayment,
  UpdatePayment,
} from './payments.model';
import APIError from '@/lib/errors/APIError';
import logger from '@/configs/logger';

export interface PaymentQueryOptions {
  status?: string;
  processedBy?: string;
  minAmount?: number;
  maxAmount?: number;
  startDate?: Date;
  endDate?: Date;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaymentStatistics {
  total: number;
  totalAmount: number;
  completed: number;
  pending: number;
  failed: number;
  byStatus: Array<{ status: string; count: number; amount: number }>;
  byMonth: Array<{ month: string; count: number; amount: number }>;
}

export class PaymentService {
  // Create a new payment
  async createPayment(
    paymentData: CreatePayment,
    userId: string,
    userRole: string
  ): Promise<Payment> {
    try {
      // Validate user role can create payments
      if (!['tehsildar', 'collector', 'admin'].includes(userRole)) {
        throw new APIError({
          STATUS: 403,
          TITLE: 'Permission Denied',
          MESSAGE:
            'Only tehsildars, collectors, and admins can create payments',
        });
      }

      // Create payment
      const newPayment = new PaymentModel({
        ...paymentData,
        processedBy: userId,
      });

      const savedPayment = await newPayment.save();
      logger.info(`Payment created: ${savedPayment._id} by user: ${userId}`);

      return savedPayment;
    } catch (error) {
      logger.error('Error creating payment:', error);
      throw error;
    }
  }

  // Get all payments with filtering and pagination
  async getPayments(
    options: PaymentQueryOptions = {},
    userId: string,
    userRole: string
  ): Promise<{
    docs: Payment[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  }> {
    try {
      // Validate user role can view all payments
      if (!['collector', 'admin'].includes(userRole)) {
        throw new APIError({
          STATUS: 403,
          TITLE: 'Permission Denied',
          MESSAGE: 'Only collectors and admins can view all payments',
        });
      }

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
      } = options;

      // Build query
      const query: any = {};
      if (status) query.status = status;
      if (processedBy) query.processedBy = processedBy;
      if (minAmount || maxAmount) {
        query.amount = {};
        if (minAmount) query.amount.$gte = minAmount;
        if (maxAmount) query.amount.$lte = maxAmount;
      }
      if (startDate || endDate) {
        query.createdAt = {};
        if (startDate) query.createdAt.$gte = startDate;
        if (endDate) query.createdAt.$lte = endDate;
      }

      // Calculate pagination
      const skip = (page - 1) * limit;
      const sort: any = {};
      sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

      // Execute queries
      const [docs, total] = await Promise.all([
        PaymentModel.find(query)
          .populate('processedBy', 'name email rahatRole')
          .sort(sort)
          .skip(skip)
          .limit(limit)
          .lean(),
        PaymentModel.countDocuments(query),
      ]);

      const totalPages = Math.ceil(total / limit);
      const hasNextPage = page < totalPages;
      const hasPreviousPage = page > 1;

      return {
        docs,
        total,
        page,
        limit,
        totalPages,
        hasNextPage,
        hasPreviousPage,
      };
    } catch (error) {
      logger.error('Error getting payments:', error);
      throw error;
    }
  }

  // Get payments by user
  async getPaymentsByUser(
    userId: string,
    userRole: string,
    options: PaymentQueryOptions = {}
  ): Promise<{
    docs: Payment[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  }> {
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
      } = options;

      // Build query - user can only see their own payments or payments they processed
      const query: any = {
        $or: [
          { processedBy: userId }, // Payments processed by the user
        ],
      };

      // Add filters
      if (status) query.status = status;
      if (minAmount || maxAmount) {
        query.amount = {};
        if (minAmount) query.amount.$gte = minAmount;
        if (maxAmount) query.amount.$lte = maxAmount;
      }
      if (startDate || endDate) {
        query.createdAt = {};
        if (startDate) query.createdAt.$gte = startDate;
        if (endDate) query.createdAt.$lte = endDate;
      }

      // Calculate pagination
      const skip = (page - 1) * limit;
      const sort: any = {};
      sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

      // Execute queries
      const [docs, total] = await Promise.all([
        PaymentModel.find(query)
          .populate('processedBy', 'name email rahatRole')
          .sort(sort)
          .skip(skip)
          .limit(limit)
          .lean(),
        PaymentModel.countDocuments(query),
      ]);

      const totalPages = Math.ceil(total / limit);
      const hasNextPage = page < totalPages;
      const hasPreviousPage = page > 1;

      return {
        docs,
        total,
        page,
        limit,
        totalPages,
        hasNextPage,
        hasPreviousPage,
      };
    } catch (error) {
      logger.error('Error getting payments by user:', error);
      throw error;
    }
  }

  // Get payment by ID
  async getPaymentById(
    paymentId: string,
    userId: string,
    userRole: string
  ): Promise<Payment> {
    try {
      const payment = await PaymentModel.findById(paymentId)
        .populate('processedBy', 'name email rahatRole')
        .lean();

      if (!payment) {
        throw new APIError({
          STATUS: 404,
          TITLE: 'Payment Not Found',
          MESSAGE: 'Payment not found',
        });
      }

      // Check if user can access this payment
      if (
        userRole !== 'admin' &&
        userRole !== 'collector' &&
        payment.processedBy !== userId
      ) {
        throw new APIError({
          STATUS: 403,
          TITLE: 'Permission Denied',
          MESSAGE: 'You do not have permission to view this payment',
        });
      }

      return payment;
    } catch (error) {
      logger.error('Error getting payment by ID:', error);
      throw error;
    }
  }

  // Update payment
  async updatePayment(
    paymentId: string,
    updateData: UpdatePayment,
    userId: string,
    userRole: string
  ): Promise<Payment> {
    try {
      // Validate user role can update payments
      if (!['admin', 'collector'].includes(userRole)) {
        throw new APIError({
          STATUS: 403,
          TITLE: 'Permission Denied',
          MESSAGE: 'Only admins and collectors can update payments',
        });
      }

      const payment = await PaymentModel.findById(paymentId);
      if (!payment) {
        throw new APIError({
          STATUS: 404,
          TITLE: 'Payment Not Found',
          MESSAGE: 'Payment not found',
        });
      }

      // Check if payment can be updated (only pending payments can be updated)
      if (payment.status === 'completed' && updateData.status !== 'completed') {
        throw new APIError({
          STATUS: 400,
          TITLE: 'Invalid Update',
          MESSAGE: 'Completed payments cannot be updated',
        });
      }

      // Update payment
      const updatedPayment = await PaymentModel.findByIdAndUpdate(
        paymentId,
        {
          ...updateData,
          updatedAt: new Date(),
        },
        { new: true }
      ).populate('processedBy', 'name email rahatRole');

      if (!updatedPayment) {
        throw new APIError({
          STATUS: 404,
          TITLE: 'Payment Not Found',
          MESSAGE: 'Payment not found',
        });
      }

      logger.info(`Payment updated: ${paymentId} by user: ${userId}`);

      return updatedPayment;
    } catch (error) {
      logger.error('Error updating payment:', error);
      throw error;
    }
  }

  // Delete payment
  async deletePayment(
    paymentId: string,
    userId: string,
    userRole: string
  ): Promise<void> {
    try {
      // Only admins can delete payments
      if (userRole !== 'admin') {
        throw new APIError({
          STATUS: 403,
          TITLE: 'Permission Denied',
          MESSAGE: 'Only admins can delete payments',
        });
      }

      const payment = await PaymentModel.findById(paymentId);
      if (!payment) {
        throw new APIError({
          STATUS: 404,
          TITLE: 'Payment Not Found',
          MESSAGE: 'Payment not found',
        });
      }

      // Check if payment can be deleted (only pending payments can be deleted)
      if (payment.status !== 'pending') {
        throw new APIError({
          STATUS: 400,
          TITLE: 'Invalid Deletion',
          MESSAGE: 'Only pending payments can be deleted',
        });
      }

      await PaymentModel.findByIdAndDelete(paymentId);
      logger.info(`Payment deleted: ${paymentId} by user: ${userId}`);
    } catch (error) {
      logger.error('Error deleting payment:', error);
      throw error;
    }
  }

  // Update payment status
  async updatePaymentStatus(
    paymentId: string,
    status: 'completed' | 'pending' | 'failed',
    userId: string,
    userRole: string,
    remark?: string
  ): Promise<Payment> {
    try {
      // Validate user role can update payment status
      if (!['admin', 'collector'].includes(userRole)) {
        throw new APIError({
          STATUS: 403,
          TITLE: 'Permission Denied',
          MESSAGE: 'Only admins and collectors can update payment status',
        });
      }

      const payment = await PaymentModel.findById(paymentId);
      if (!payment) {
        throw new APIError({
          STATUS: 404,
          TITLE: 'Payment Not Found',
          MESSAGE: 'Payment not found',
        });
      }

      // Update payment status
      const updatedPayment = await PaymentModel.findByIdAndUpdate(
        paymentId,
        {
          status,
          remark: remark || payment.remark,
          updatedAt: new Date(),
        },
        { new: true }
      ).populate('processedBy', 'name email rahatRole');

      if (!updatedPayment) {
        throw new APIError({
          STATUS: 404,
          TITLE: 'Payment Not Found',
          MESSAGE: 'Payment not found',
        });
      }

      logger.info(
        `Payment status updated: ${paymentId} to ${status} by user: ${userId}`
      );

      return updatedPayment;
    } catch (error) {
      logger.error('Error updating payment status:', error);
      throw error;
    }
  }

  // Get payment statistics
  async getPaymentStatistics(
    userId: string,
    userRole: string
  ): Promise<PaymentStatistics> {
    try {
      let query = {};

      // If not admin/collector, only show user's payments
      if (!['admin', 'collector'].includes(userRole)) {
        query = { processedBy: userId };
      }

      const stats = await PaymentModel.aggregate([
        { $match: query },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            totalAmount: { $sum: '$amount' },
            completed: {
              $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
            },
            pending: {
              $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] },
            },
            failed: {
              $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] },
            },
            byStatus: {
              $push: {
                status: '$status',
                amount: '$amount',
              },
            },
          },
        },
      ]);

      // Process byStatus data
      const byStatusMap = new Map();
      if (stats[0]?.byStatus) {
        stats[0].byStatus.forEach((item: any) => {
          if (!byStatusMap.has(item.status)) {
            byStatusMap.set(item.status, {
              status: item.status,
              count: 0,
              amount: 0,
            });
          }
          byStatusMap.get(item.status).count += 1;
          byStatusMap.get(item.status).amount += item.amount;
        });
      }

      // Get monthly statistics
      const monthlyStats = await PaymentModel.aggregate([
        { $match: query },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            count: { $sum: 1 },
            amount: { $sum: '$amount' },
          },
        },
        { $sort: { '_id.year': -1, '_id.month': -1 } },
        { $limit: 12 },
      ]);

      const byMonth = monthlyStats.map((item: any) => ({
        month: `${item._id.year}-${item._id.month.toString().padStart(2, '0')}`,
        count: item.count,
        amount: item.amount,
      }));

      return {
        total: stats[0]?.total || 0,
        totalAmount: stats[0]?.totalAmount || 0,
        completed: stats[0]?.completed || 0,
        pending: stats[0]?.pending || 0,
        failed: stats[0]?.failed || 0,
        byStatus: Array.from(byStatusMap.values()),
        byMonth,
      };
    } catch (error) {
      logger.error('Error getting payment statistics:', error);
      throw error;
    }
  }

  // Bulk update payment statuses
  async bulkUpdatePaymentStatuses(
    paymentIds: string[],
    status: 'completed' | 'pending' | 'failed',
    userId: string,
    userRole: string,
    remark?: string
  ): Promise<{ success: number; failed: number; errors: string[] }> {
    try {
      // Validate user role can perform bulk updates
      if (!['admin', 'collector'].includes(userRole)) {
        throw new APIError({
          STATUS: 403,
          TITLE: 'Permission Denied',
          MESSAGE: 'Only admins and collectors can perform bulk updates',
        });
      }

      const results = await Promise.allSettled(
        paymentIds.map((id) =>
          this.updatePaymentStatus(id, status, userId, userRole, remark)
        )
      );

      const success = results.filter(
        (result) => result.status === 'fulfilled'
      ).length;
      const failed = results.filter(
        (result) => result.status === 'rejected'
      ).length;
      const errors = results
        .filter((result) => result.status === 'rejected')
        .map(
          (result) =>
            (result as PromiseRejectedResult).reason?.message || 'Unknown error'
        );

      logger.info(
        `Bulk payment status update: ${success} successful, ${failed} failed by user: ${userId}`
      );

      return { success, failed, errors };
    } catch (error) {
      logger.error('Error in bulk payment status update:', error);
      throw error;
    }
  }

  // Search payments
  async searchPayments(
    searchTerm: string,
    userId: string,
    userRole: string,
    options: PaymentQueryOptions = {}
  ): Promise<{
    docs: Payment[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        sortBy = 'createdAt',
        sortOrder = 'desc',
      } = options;

      // Build search query
      const searchQuery = {
        $or: [
          { remark: { $regex: searchTerm, $options: 'i' } },
          { _id: { $regex: searchTerm, $options: 'i' } },
        ],
      };

      // Calculate pagination
      const skip = (page - 1) * limit;
      const sort: any = {};
      sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

      // Execute queries
      const [docs, total] = await Promise.all([
        PaymentModel.find(searchQuery)
          .populate('processedBy', 'name email rahatRole')
          .sort(sort)
          .skip(skip)
          .limit(limit)
          .lean(),
        PaymentModel.countDocuments(searchQuery),
      ]);

      const totalPages = Math.ceil(total / limit);
      const hasNextPage = page < totalPages;
      const hasPreviousPage = page > 1;

      return {
        docs,
        total,
        page,
        limit,
        totalPages,
        hasNextPage,
        hasPreviousPage,
      };
    } catch (error) {
      logger.error('Error searching payments:', error);
      throw error;
    }
  }
}
