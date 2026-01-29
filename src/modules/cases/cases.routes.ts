import { Router, Request, Response } from 'express';
import { CaseService, WorkflowAction, DocumentUpload } from './cases.service';
import { createZodCaseSchema, updateZodCaseSchema } from './cases.model';
import Respond from '../../lib/respond';
import APIError from '../../lib/errors/APIError';
import logger from '../../configs/logger';
import { validateRequest } from '@/middlewares/zod-validate-request';
import { PDFGenerator } from '../../lib/pdf-generator';
import { db } from '@/configs/db/mongodb';

const router = Router();
const caseService = new CaseService();

/** Normalize route param to string (Express types can be string | string[]). */
const paramStr = (v: string | string[] | undefined): string =>
  Array.isArray(v) ? (v[0] ?? '') : (v ?? '');

// Create a new case
router.post('/', async (req: Request, res: Response) => {
  try {
    const validatedData = createZodCaseSchema.parse({
      ...req.body,
      victim: {
        ...req.body.victim,
        dob: new Date(req.body.victim.dob),
        dod: new Date(req.body.victim.dod),
      },
    });
    const userRole = req.user?.rahatRole || 'user';
    const { caseType, thanaInchargeId } = req.body;

    if (!caseType || !['unnatural-death', 'hit-and-run'].includes(caseType)) {
      throw new APIError({
        STATUS: 400,
        TITLE: 'Invalid Case Type',
        MESSAGE: 'Case type must be either "unnatural-death" or "hit-and-run"',
      });
    }

    if (!thanaInchargeId) {
      throw new APIError({
        STATUS: 400,
        TITLE: 'Missing Thana Incharge ID',
        MESSAGE: 'Thana incharge ID is required',
      });
    }

    const newCase = await caseService.createCase(
      validatedData,
      caseType,
      thanaInchargeId,
      req.user!.id,
      userRole
    );

    Respond(
      res,
      {
        message: 'Case created successfully',
        data: newCase,
      },
      201
    );
  } catch (error) {
    if (error instanceof APIError) {
      Respond(res, error.serializeError(), error.statusCode);
    } else {
      logger.error('Error creating case:', error);
      Respond(
        res,
        {
          message: 'Failed to create case',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        500
      );
    }
  }
});

// Get all cases with filtering and pagination
router.get('/', async (req: Request, res: Response) => {
  try {
    const {
      stage,
      status,
      createdBy,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const options = {
      stage: stage as string,
      status: status as string,
      createdBy: createdBy as string,
      page: parseInt(page as string),
      limit: parseInt(limit as string),
      sortBy: sortBy as string,
      sortOrder: sortOrder as 'asc' | 'desc',
    };

    const userRole = req.user?.rahatRole || 'user';
    const cases = await caseService.getCases(options, req.user!.id, userRole);

    Respond(
      res,
      {
        message: 'Cases fetched successfully',
        data: cases,
      },
      200
    );
  } catch (error) {
    if (error instanceof APIError) {
      Respond(res, error.serializeError(), error.statusCode);
    } else {
      logger.error('Error getting cases:', error);
      Respond(
        res,
        {
          message: 'Failed to fetch cases',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        500
      );
    }
  }
});

// Get pending cases for the current user's role
router.get('/my-pending', async (req: Request, res: Response) => {
  try {
    const userRole = req.user?.rahatRole || 'user';
    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;
    const cases = await caseService.getMyPendingCases(req.user!.id, userRole, {
      page: parseInt(page as string),
      limit: parseInt(limit as string),
      sortBy: sortBy as string,
      sortOrder: sortOrder as 'asc' | 'desc',
    });

    Respond(
      res,
      {
        message: 'Pending cases fetched successfully',
        data: cases,
      },
      200
    );
  } catch (error) {
    if (error instanceof APIError) {
      Respond(res, error.serializeError(), error.statusCode);
    } else {
      logger.error('Error getting pending cases:', error);
      Respond(
        res,
        {
          message: 'Failed to fetch pending cases',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        500
      );
    }
  }
});

// Get cases ready to be closed for tehsildars
router.get('/ready-to-close', async (req: Request, res: Response) => {
  try {
    const userRole = req.user?.rahatRole || 'user';
    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const cases = await caseService.getCasesReadyToClose(
      req.user!.id,
      userRole,
      {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'asc' | 'desc',
      }
    );

    Respond(
      res,
      {
        message: 'Cases ready to close fetched successfully',
        data: cases,
      },
      200
    );
  } catch (error) {
    if (error instanceof APIError) {
      Respond(res, error.serializeError(), error.statusCode);
    } else {
      logger.error('Error getting cases ready to close:', error);
      Respond(
        res,
        {
          message: 'Failed to fetch cases ready to close',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        500
      );
    }
  }
});

// Get case by ID
router.get('/:caseId', async (req: Request, res: Response) => {
  try {
    const caseId = paramStr(req.params.caseId);
    const userRole = req.user?.rahatRole || 'user';
    const caseDoc = await caseService.getCaseById(
      caseId,
      req.user!.id,
      userRole
    );

    Respond(
      res,
      {
        message: 'Case fetched successfully',
        data: caseDoc,
      },
      200
    );
  } catch (error) {
    if (error instanceof APIError) {
      Respond(res, error.serializeError(), error.statusCode);
    } else {
      logger.error('Error getting case by ID:', error);
      Respond(
        res,
        {
          message: 'Failed to fetch case',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        500
      );
    }
  }
});

// Get case workflow status and available actions
router.get('/:caseId/workflow/status', async (req: Request, res: Response) => {
  try {
    const caseId = paramStr(req.params.caseId);
    const userRole = req.user?.rahatRole || 'user';
    const workflowStatus = await caseService.getCaseWorkflowStatus(
      caseId,
      req.user!.id,
      userRole
    );

    Respond(
      res,
      {
        message: 'Case workflow status fetched successfully',
        data: workflowStatus,
      },
      200
    );
  } catch (error) {
    if (error instanceof APIError) {
      Respond(res, error.serializeError(), error.statusCode);
    } else {
      logger.error('Error getting case workflow status:', error);
      Respond(
        res,
        {
          message: 'Failed to fetch case workflow status',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        500
      );
    }
  }
});

// Update case workflow
router.put('/:caseId/workflow', async (req: Request, res: Response) => {
  try {
    const caseId = paramStr(req.params.caseId);
    const { action, remark } = req.body;

    if (!action) {
      throw new APIError({
        STATUS: 400,
        TITLE: 'Missing Action',
        MESSAGE: 'Workflow action is required',
      });
    }

    const validActions = [
      'forward',
      'approve',
      'reject',
      'terminate',
      'release_notice',
    ];
    if (!validActions.includes(action)) {
      throw new APIError({
        STATUS: 400,
        TITLE: 'Invalid Action',
        MESSAGE: `Action must be one of: ${validActions.join(', ')}`,
      });
    }

    const userRole = req.user?.rahatRole || 'user';
    const workflowAction: WorkflowAction = {
      action,
      remark,
      userId: req.user!.id,
      userRole,
    };

    const updatedCase = await caseService.updateCaseWorkflow(
      caseId,
      workflowAction,
      req.user!.id,
      userRole
    );

    Respond(
      res,
      {
        message: 'Case workflow updated successfully',
        data: updatedCase,
      },
      200
    );
  } catch (error) {
    if (error instanceof APIError) {
      Respond(res, error.serializeError(), error.statusCode);
    } else {
      logger.error('Error updating case workflow:', error);
      Respond(
        res,
        {
          message: 'Failed to update case workflow',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        500
      );
    }
  }
});

// Upload documents to case
router.post('/:caseId/documents', async (req: Request, res: Response) => {
  try {
    const caseId = paramStr(req.params.caseId);
    const { documents } = req.body;

    if (!documents || !Array.isArray(documents) || documents.length === 0) {
      throw new APIError({
        STATUS: 400,
        TITLE: 'Missing Documents',
        MESSAGE: 'Documents array is required and must not be empty',
      });
    }

    const validDocumentTypes = [
      'patwari-inspection',
      'postmortem-report',
      'inspection-report',
    ];

    for (const doc of documents) {
      if (!doc.fileId || !doc.documentType) {
        throw new APIError({
          STATUS: 400,
          TITLE: 'Invalid Document Data',
          MESSAGE: 'Each document must have fileId and documentType',
        });
      }

      if (!validDocumentTypes.includes(doc.documentType)) {
        throw new APIError({
          STATUS: 400,
          TITLE: 'Invalid Document Type',
          MESSAGE: `Document type must be one of: ${validDocumentTypes.join(', ')}`,
        });
      }
    }

    const userRole = req.user?.rahatRole || 'user';
    const documentUploads: DocumentUpload[] = documents.map((doc) => ({
      fileId: doc.fileId,
      documentType: doc.documentType,
      uploadedBy: req.user!.id,
    }));

    const updatedCase = await caseService.uploadDocuments(
      caseId,
      documentUploads,
      req.user!.id,
      userRole
    );

    Respond(
      res,
      {
        message: 'Documents uploaded successfully',
        data: updatedCase,
      },
      200
    );
  } catch (error) {
    if (error instanceof APIError) {
      Respond(res, error.serializeError(), error.statusCode);
    } else {
      logger.error('Error uploading documents:', error);
      Respond(
        res,
        {
          message: 'Failed to upload documents',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        500
      );
    }
  }
});

// Close case and create payment
router.post('/:caseId/close', async (req: Request, res: Response) => {
  try {
    const caseId = paramStr(req.params.caseId);
    const { amount, remark, paymentMethod, beneficiaryDetails } = req.body;

    const userRole = req.user?.rahatRole || 'user';

    // Validate required payment details
    if (!amount || typeof amount !== 'number') {
      throw new APIError({
        STATUS: 400,
        TITLE: 'Missing Payment Amount',
        MESSAGE: 'Payment amount is required and must be a number',
      });
    }

    if (!beneficiaryDetails || !beneficiaryDetails.name) {
      throw new APIError({
        STATUS: 400,
        TITLE: 'Missing Beneficiary Details',
        MESSAGE: 'Beneficiary name is required',
      });
    }

    // Validate bank details for bank transfers
    if (paymentMethod === 'bank_transfer') {
      if (
        !beneficiaryDetails.accountNumber ||
        !beneficiaryDetails.bankName ||
        !beneficiaryDetails.ifscCode
      ) {
        throw new APIError({
          STATUS: 400,
          TITLE: 'Missing Bank Details',
          MESSAGE:
            'Account number, bank name, and IFSC code are required for bank transfers',
        });
      }
    }

    const paymentDetails = {
      amount,
      remark,
      paymentMethod: paymentMethod || 'bank_transfer',
      beneficiaryDetails,
    };

    const closedCase = await caseService.closeCase(
      caseId,
      paymentDetails,
      req.user!.id,
      userRole
    );

    Respond(
      res,
      {
        message: 'Case closed and payment processed successfully',
        data: closedCase,
      },
      200
    );
  } catch (error) {
    if (error instanceof APIError) {
      Respond(res, error.serializeError(), error.statusCode);
    } else {
      logger.error('Error closing case:', error);
      Respond(
        res,
        {
          message: 'Failed to close case',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        500
      );
    }
  }
});

// Generate case PDF
router.get('/:caseId/pdf', async (req: Request, res: Response) => {
  try {
    const caseId = paramStr(req.params.caseId);
    const userRole = req.user?.rahatRole || 'user';

    // Get case data
    const caseDoc = await caseService.getCaseById(
      caseId,
      req.user!.id,
      userRole
    );

    // Generate PDF
    const PDFGenerator = await import('../../lib/pdf-generator');
    const pdfDoc = PDFGenerator.PDFGenerator.generateCasePDF(caseDoc);

    // Set response headers for PDF download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="case-${caseId}.pdf"`
    );
    res.setHeader('Cache-Control', 'no-cache');

    // Pipe PDF to response
    pdfDoc.pipe(res);
    pdfDoc.end();
  } catch (error) {
    if (error instanceof APIError) {
      Respond(res, error.serializeError(), error.statusCode);
    } else {
      logger.error('Error generating case PDF:', error);
      Respond(
        res,
        {
          message: 'Failed to generate case PDF',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        500
      );
    }
  }
});

// Generate final case PDF (for closed cases)
router.get('/:caseId/final-pdf', async (req: Request, res: Response) => {
  try {
    const caseId = paramStr(req.params.caseId);
    const userRole = req.user?.rahatRole || 'user';

    // Get case data
    const caseDoc = await caseService.getCaseById(
      caseId,
      req.user!.id,
      userRole
    );

    // Check if case is closed
    if (caseDoc.stage !== 'closed') {
      throw new APIError({
        STATUS: 400,
        TITLE: 'Case Not Closed',
        MESSAGE: 'Final PDF can only be generated for closed cases',
      });
    }

    // Check if case has payment information
    if (!caseDoc.paymentId) {
      throw new APIError({
        STATUS: 400,
        TITLE: 'Payment Not Found',
        MESSAGE:
          'Final PDF requires payment information. Please ensure the case has been properly closed with payment.',
      });
    }

    // Generate final PDF
    const PDFGenerator = await import('../../lib/pdf-generator');
    const pdfDoc = PDFGenerator.PDFGenerator.generateFinalCasePDF(caseDoc);

    // Set response headers for PDF download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="final-case-${caseId}.pdf"`
    );
    res.setHeader('Cache-Control', 'no-cache');

    // Pipe PDF to response
    pdfDoc.pipe(res);
    pdfDoc.end();
  } catch (error) {
    if (error instanceof APIError) {
      Respond(res, error.serializeError(), error.statusCode);
    } else {
      logger.error('Error generating final case PDF:', error);
      Respond(
        res,
        {
          message: 'Failed to generate final case PDF',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        500
      );
    }
  }
});

// Get case statistics
router.get('/stats/overview', async (req: Request, res: Response) => {
  try {
    const userRole = req.user?.rahatRole || 'user';
    const stats = await caseService.getCaseStatistics(req.user!.id, userRole);

    Respond(
      res,
      {
        message: 'Case statistics fetched successfully',
        data: stats,
      },
      200
    );
  } catch (error) {
    if (error instanceof APIError) {
      Respond(res, error.serializeError(), error.statusCode);
    } else {
      logger.error('Error getting case statistics:', error);
      Respond(
        res,
        {
          message: 'Failed to fetch case statistics',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        500
      );
    }
  }
});

// Get workflow stages info
router.get('/workflow/stages', async (req: Request, res: Response) => {
  try {
    const stages = [
      {
        stage: 1,
        name: 'Created',
        description: 'Case created with victim details',
        roles: ['tehsildar'],
        actions: ['forward'],
        nextStage: 'doc_upload',
      },
      {
        stage: 2,
        name: 'Document Upload',
        description:
          'Upload required documents (Patwari Inspection, Postmortem Report, Inspection Report)',
        roles: ['tehsildar', 'thana-incharge'],
        actions: ['forward'],
        nextStage: 'sdm_review',
        requiredDocuments: 3,
      },
      {
        stage: 3,
        name: 'SDM Review',
        description: 'SDM reviews case and documents',
        roles: ['sdm'],
        actions: ['approve', 'reject'],
        nextStage: 'rahat_shakha_review',
        rejectStage: 'doc_upload',
      },
      {
        stage: 4,
        name: 'Rahat Shakha Review',
        description: 'Rahat Shakha reviews case',
        roles: ['rahat-shakha'],
        actions: ['approve', 'reject'],
        nextStage: 'oic_review',
        rejectStage: 'sdm_review',
      },
      {
        stage: 5,
        name: 'OIC Review',
        description: 'OIC reviews case',
        roles: ['oic'],
        actions: ['approve', 'reject'],
        nextStage: 'additional_collector_review',
        rejectStage: 'rahat_shakha_review',
      },
      {
        stage: 6,
        name: 'Additional Collector Review',
        description: 'Additional Collector reviews case',
        roles: ['additional-collector'],
        actions: ['approve', 'reject'],
        nextStage: 'collector_approval',
        rejectStage: 'oic_review',
      },
      {
        stage: 7,
        name: 'Collector Approval',
        description: 'Collector makes final decision',
        roles: ['collector'],
        actions: ['approve', 'reject', 'terminate'],
        nextStage: 'additional_collector_2',
        rejectStage: 'additional_collector_review',
        terminateStage: 'closed',
      },
      {
        stage: 8,
        name: 'Notice Release',
        description: 'Release notice to proceed',
        roles: ['additional-collector'],
        actions: ['release_notice'],
        nextStage: 'closed',
      },
      {
        stage: 9,
        name: 'Closed',
        description: 'Case closed and payment processed',
        roles: ['tehsildar'],
        actions: [],
        final: true,
      },
    ];

    Respond(
      res,
      {
        message: 'Workflow stages fetched successfully',
        data: stages,
      },
      200
    );
  } catch (error) {
    logger.error('Error getting workflow stages:', error);
    Respond(
      res,
      {
        message: 'Failed to fetch workflow stages',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      500
    );
  }
});

// Get document types info
router.get('/documents/types', async (req: Request, res: Response) => {
  try {
    const documentTypes = [
      {
        type: 'patwari-inspection',
        name: 'Patwari Inspection Report',
        description: 'Official inspection report from Patwari',
        required: true,
        uploadedBy: 'tehsildar',
      },
      {
        type: 'postmortem-report',
        name: 'Postmortem Report',
        description: 'Medical postmortem examination report',
        required: true,
        uploadedBy: 'thana-incharge',
      },
      {
        type: 'inspection-report',
        name: 'Inspection Report',
        description: 'Official inspection report from authorities',
        required: true,
        uploadedBy: 'thana-incharge',
      },
    ];

    Respond(
      res,
      {
        message: 'Document types fetched successfully',
        data: documentTypes,
      },
      200
    );
  } catch (error) {
    logger.error('Error getting document types:', error);
    Respond(
      res,
      {
        message: 'Failed to fetch document types',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      500
    );
  }
});

router.get('/search/thana-incharge', async (req: Request, res: Response) => {
  try {
    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      q,
    } = req.query;

    const pageNumber = parseInt(page as string);
    const limitNumber = parseInt(limit as string);
    const skip = (pageNumber - 1) * limitNumber;
    const sort: any = {};
    sort[sortBy as string] = sortOrder === 'desc' ? -1 : 1;

    let query: any = {
      rahatRole: 'thana-incharge',
    };
    if (q) {
      query.$or = [
        {
          name: { $regex: q, $options: 'i' },
        },
        {
          email: { $regex: q, $options: 'i' },
        },
      ];
    }

    const [docs, total] = await Promise.all([
      await db
        .collection('user')
        .find(query)
        .skip(skip)
        .limit(limitNumber)
        .sort(sort)
        .toArray(),
      await db.collection('user').countDocuments(query),
    ]);

    Respond(
      res,
      {
        message: 'Thana incharge fetched successfully',
        data: {
          docs,
          totalDocs: total,
          page: pageNumber,
          limit: limitNumber,
          totalPages: Math.ceil(total / limitNumber),
          nextPage: pageNumber < Math.ceil(total / limitNumber),
          prevPage: pageNumber > 1,
        },
      },
      200
    );
  } catch (error) {
    logger.error('Error searching thana incharge:', error);
    throw error;
  }
});

export default router;
