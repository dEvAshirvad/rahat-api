import mongoose from 'mongoose';
import z from 'zod';

type PaymentMethod = 'bank_transfer' | 'cash' | 'cheque' | 'online';

const paymentZodSchema = z.object({
  id: z.string(),
  status: z.enum(['completed', 'pending', 'failed']).default('completed'),
  amount: z.number().default(150000), // ₹1.5 lakh
  remark: z.string(),
  processedBy: z.string(),
  paymentMethod: z
    .enum(['bank_transfer', 'cash', 'cheque', 'online'])
    .default('bank_transfer'),
  beneficiaryDetails: z
    .object({
      name: z.string(),
      accountNumber: z.string().optional(),
      bankName: z.string().optional(),
      ifscCode: z.string().optional(),
    })
    .optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

const createZodPaymentSchema = paymentZodSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

const updateZodPaymentSchema = paymentZodSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

type Payment = z.infer<typeof paymentZodSchema>;
type CreatePayment = z.infer<typeof createZodPaymentSchema>;
type UpdatePayment = z.infer<typeof updateZodPaymentSchema>;

const paymentSchema = new mongoose.Schema<Payment>(
  {
    status: {
      type: String,
      enum: ['completed', 'pending', 'failed'],
      required: true,
      default: 'completed',
    },
    amount: {
      type: Number,
      required: true,
    },
    remark: {
      type: String,
      required: true,
    },
    processedBy: {
      type: String,
      required: true,
    },
    paymentMethod: {
      type: String,
      enum: ['bank_transfer', 'cash', 'cheque', 'online'],
      default: 'bank_transfer',
    },
    beneficiaryDetails: {
      name: { type: String, required: true },
      accountNumber: { type: String, required: false },
      bankName: { type: String, required: false },
      ifscCode: { type: String, required: false },
    },
  },
  { timestamps: true }
);

const PaymentModel = mongoose.model<Payment>('tbl_payments', paymentSchema);

export {
  PaymentModel,
  paymentZodSchema,
  createZodPaymentSchema,
  updateZodPaymentSchema,
  Payment,
  CreatePayment,
  UpdatePayment,
  PaymentMethod,
};
