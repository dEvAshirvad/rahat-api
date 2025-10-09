import mongoose, { Schema } from 'mongoose';
import z from 'zod';

const relativeZodSchema = z.object({
  name: z.string(),
  contact: z.string(),
  relation: z.string(),
});

const victimZodSchema = z.object({
  name: z.string(),
  dob: z.date(),
  dod: z.date(),
  address: z.string(),
  description: z.string(),
  relative: relativeZodSchema,
});

const stageZodEnum = z.enum([
  'created',
  'doc_upload',
  'sdm_review',
  'rahat_shakha_review',
  'oic_review',
  'additional_collector_review',
  'collector_approval',
  'additional_collector_2',
  'closed',
  'terminated',
]);

const statusZodEnum = z.enum([
  'pending',
  'approved',
  'rejected',
  'closed',
  'terminated',
]);

const roleZodEnum = z.enum([
  'tehsildar',
  'thana-incharge',
  'sdm',
  'rahat-shakha',
  'oic',
  'additional-collector',
  'collector',
]);

const remarkZodSchema = z.array(
  z.object({
    stage: z.number().min(1).max(8),
    remark: z.string(),
    userId: z.string(),
    date: z.date().default(() => new Date()),
  })
);

// Document schema
const documentZodSchema = z.object({
  fileId: z.string(),
  type: z.enum([
    'patwari-inspection',
    'postmortem-report',
    'inspection-report',
  ]),
});

// Role-User mapping schema
const roleUserMapZodSchema = z.object({
  tehsildar: z.string().optional(),
  'thana-incharge': z.string().optional(),
  sdm: z.string().optional(),
  'rahat-shakha': z.string().optional(),
  oic: z.string().optional(),
  'additional-collector': z.string().optional(),
  collector: z.string().optional(),
});

const caseTypeZodEnum = z.enum(['unnatural-death', 'hit-and-run']);

const caseZodSchema = z.object({
  caseId: z.string(),
  caseType: caseTypeZodEnum,
  roleUserMap: roleUserMapZodSchema,
  victim: victimZodSchema,
  stage: stageZodEnum,
  status: statusZodEnum,
  currentRoles: z.array(roleZodEnum),
  documents: z.array(documentZodSchema),
  paymentId: z.string().optional(),
  remarks: remarkZodSchema,
  createdBy: z.string().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

const createZodCaseSchema = caseZodSchema.omit({
  caseId: true,
  caseType: true,
  stage: true,
  status: true,
  roleUserMap: true,
  currentRoles: true,
  documents: true,
  paymentId: true,
  remarks: true,
  createdBy: true,
  createdAt: true,
  updatedAt: true,
});

const updateZodCaseSchema = caseZodSchema.omit({
  caseId: true,
  stage: true,
  status: true,
  roleUserMap: true,
  createdBy: true,
  currentRoles: true,
  createdAt: true,
  updatedAt: true,
});

type RoleUserMap = z.infer<typeof roleUserMapZodSchema>;
type Case = z.infer<typeof caseZodSchema>;
type CreateCase = z.infer<typeof createZodCaseSchema>;
type UpdateCase = z.infer<typeof updateZodCaseSchema>;

const generateCaseId = () => {
  const year = new Date().getFullYear();
  const randomPart = () => Math.floor(1000 + Math.random() * 9000);
  return `RAHAT-${year}-${randomPart()}-${randomPart()}`;
};

const caseSchema = new mongoose.Schema<Case>(
  {
    caseId: {
      type: String,
      unique: true,
      required: true,
      default: generateCaseId,
    },
    caseType: {
      type: String,
      enum: ['hit-and-run', 'unnatural-death'],
      required: true,
    },
    roleUserMap: {
      tehsildar: { type: String, required: false },
      'thana-incharge': { type: String, required: false },
      sdm: { type: String, required: false },
      'rahat-shakha': { type: String, required: false },
      oic: { type: String, required: false },
      'additional-collector': { type: String, required: false },
      collector: { type: String, required: false },
    },
    victim: {
      name: { type: String, required: true },
      dob: { type: Date, required: true },
      dod: { type: Date, required: true },
      address: { type: String, required: true },
      description: { type: String, required: true },
      relative: {
        name: { type: String, required: true },
        contact: { type: String, required: true },
        relation: { type: String, required: true },
      },
    },
    stage: {
      type: String,
      enum: [
        'created',
        'doc_upload',
        'sdm_review',
        'rahat_shakha_review',
        'oic_review',
        'additional_collector_review',
        'collector_approval',
        'additional_collector_2',
        'closed',
        'terminated',
      ],
      default: 'created',
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'closed', 'terminated'],
      default: 'pending',
    },
    currentRoles: [
      {
        type: String,
        enum: [
          'tehsildar',
          'thana-incharge',
          'sdm',
          'rahat-shakha',
          'oic',
          'additional-collector',
          'collector',
        ],
        default: ['tehsildar'],
      },
    ],
    documents: [
      {
        fileId: { type: mongoose.Schema.Types.ObjectId, ref: 'tbl_files' },
        type: {
          type: String,
          enum: [
            'patwari-inspection',
            'postmortem-report',
            'inspection-report',
          ],
          required: true,
        },
      },
    ],
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'tbl_payments',
      default: null,
    },
    createdBy: {
      type: String,
      required: true,
    },
    remarks: [
      {
        stage: { type: Number, min: 1, max: 8, required: true },
        remark: { type: String, required: true },
        userId: { type: String, required: true },
        date: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

// Indexes for performance
caseSchema.index({ caseId: 1 });
caseSchema.index({ stage: 1, status: 1 });
caseSchema.index({ currentRoles: 1 });
caseSchema.index({ 'roleUserMap.tehsildar': 1 });
caseSchema.index({ 'roleUserMap.sdm': 1 });
caseSchema.index({ 'roleUserMap.collector': 1 });

const CaseModel = mongoose.model('tbl_cases', caseSchema);

export {
  CaseModel,
  createZodCaseSchema,
  updateZodCaseSchema,
  caseZodSchema,
  Case,
  CreateCase,
  UpdateCase,
  RoleUserMap,
};
