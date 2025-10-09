import {
  CaseModel,
  Case,
  CreateCase,
  UpdateCase,
  RoleUserMap,
} from './cases.model';
import {
  PaymentModel,
  CreatePayment,
  PaymentMethod,
} from '../payments/payments.model';
import { FileModel } from '../files/files.model';
import APIError from '@/lib/errors/APIError';
import logger from '@/configs/logger';
import { db } from '@/configs/db/mongodb';
import { ObjectId } from 'mongodb';
import { FilterQuery, SortOrder } from 'mongoose';
import { PaginatedResult } from '@/types/global';

export interface CaseQueryOptions {
  stage?: string;
  status?: string;
  createdBy?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface WorkflowAction {
  action: 'forward' | 'approve' | 'reject' | 'terminate' | 'release_notice';
  remark?: string;
  userId: string;
  userRole: string;
}

export interface DocumentUpload {
  fileId: string;
  documentType:
    | 'patwari-inspection'
    | 'postmortem-report'
    | 'inspection-report';
  uploadedBy: string;
}

export class CaseService {
  // Auto-assign users for different roles
  private async autoAssignUsers(tehsildarId: string): Promise<RoleUserMap> {
    try {
      const tehsildar = await db.collection('user').findOne({
        _id: new ObjectId(tehsildarId),
      });
      const tehsildarJurisdiction = tehsildar?.jurisdiction || 'raipur';

      // Get users for each role
      const [sdm, rahatShakha, oic, additionalCollector, collector] =
        await Promise.all([
          db
            .collection('user')
            .findOne({ rahatRole: 'sdm', jurisdiction: tehsildarJurisdiction }),
          db.collection('user').findOne({ rahatRole: 'rahat-shakha' }),
          db.collection('user').findOne({ rahatRole: 'oic' }),
          db.collection('user').findOne({ rahatRole: 'additional-collector' }),
          db.collection('user').findOne({ rahatRole: 'collector' }),
        ]);

      return {
        tehsildar: tehsildarId,
        'thana-incharge': '', // Will be set when case is created
        sdm: sdm?._id?.toString() || '',
        'rahat-shakha': rahatShakha?._id?.toString() || '',
        oic: oic?._id?.toString() || '',
        'additional-collector': additionalCollector?._id?.toString() || '',
        collector: collector?._id?.toString() || '',
      };
    } catch (error) {
      logger.error('Error auto-assigning users:', error);
      throw error;
    }
  }

  // Create a new case
  async createCase(
    caseData: CreateCase,
    caseType: 'unnatural-death' | 'hit-and-run',
    thanaInchargeId: string,
    userId: string,
    userRole: string
  ): Promise<Case> {
    try {
      // Validate user role can create cases
      if (userRole !== 'tehsildar') {
        throw new APIError({
          STATUS: 403,
          TITLE: 'Permission Denied',
          MESSAGE: 'Only tehsildars can create cases',
        });
      }

      // Auto-assign users for all roles
      const roleUserMap = await this.autoAssignUsers(userId);
      roleUserMap['thana-incharge'] = thanaInchargeId;

      // Create case with initial stage and roles
      const newCase = new CaseModel({
        ...caseData,
        caseType,
        roleUserMap,
        createdBy: userId,
        stage: 'created',
        status: 'pending',
        currentRoles: ['tehsildar'],
        documents: [],
        remarks: [
          {
            stage: 1,
            remark: 'Case created',
            userId,
            date: new Date(),
          },
        ],
      });

      const savedCase = await newCase.save();
      logger.info(`Case created: ${savedCase.caseId} by user: ${userId}`);

      return savedCase;
    } catch (error) {
      logger.error('Error creating case:', error);
      throw error;
    }
  }

  // Get all cases with filtering and pagination
  async getCases(
    options: CaseQueryOptions = {},
    userId: string,
    userRole: string
  ): Promise<{
    docs: Case[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  }> {
    try {
      if (userRole !== 'collector') {
        throw new APIError({
          STATUS: 403,
          TITLE: 'Permission Denied',
          MESSAGE: 'Only collectors can get all cases',
        });
      }

      const {
        stage,
        status,
        createdBy,
        page = 1,
        limit = 10,
        sortBy = 'createdAt',
        sortOrder = 'desc',
      } = options;

      // Build query
      const query: any = {};
      if (stage) query.stage = stage;
      if (status) query.status = status;
      if (createdBy) query.createdBy = createdBy;

      // Calculate pagination
      const skip = (page - 1) * limit;
      const sort: any = {};
      sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

      // Execute queries
      const [docs, total] = await Promise.all([
        CaseModel.find(query)
          .populate('documents.fileId', 'filename originalName mimetype')
          .populate('paymentId', 'status amount remark')
          .populate('roleUserMap.thana-incharge', 'name email')
          .populate('roleUserMap.sdm', 'name email')
          .populate('roleUserMap.rahat-shakha', 'name email')
          .populate('roleUserMap.oic', 'name email')
          .populate('roleUserMap.additional-collector', 'name email')
          .populate('roleUserMap.collector', 'name email')
          .sort(sort)
          .skip(skip)
          .limit(limit)
          .lean(),
        CaseModel.countDocuments(query),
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
      logger.error('Error getting cases:', error);
      throw error;
    }
  }

  // Get pending cases for the current user's role
  async getMyPendingCases(
    userId: string,
    userRole: string,
    {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    }: {
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    } = {}
  ): Promise<PaginatedResult<Case>> {
    try {
      const skip = (page - 1) * limit;
      const sort: any = {};
      sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

      // Build query to find cases where user's role is in currentRoles and user is assigned to that role
      const query: FilterQuery<Case> = {
        currentRoles: { $in: [userRole] },
        status: 'pending',
      };

      // Add user-specific query based on role
      const roleField = `roleUserMap.${userRole}`;
      query[roleField] = userId;

      const [cases, total] = await Promise.all([
        CaseModel.find(query)
          .populate('documents', 'filename originalName mimetype')
          .populate('paymentId', 'status amount remark')
          .sort(sort)
          .skip(skip)
          .limit(limit)
          .lean(),
        CaseModel.countDocuments(query),
      ]);

      return {
        docs: cases,
        totalDocs: total,
        page,
        limit,
        totalPages: Math.ceil(cases.length / limit),
        nextPage: page < Math.ceil(cases.length / limit),
        prevPage: page > 1,
      };
    } catch (error) {
      logger.error('Error getting pending cases:', error);
      throw error;
    }
  }

  // Get case by ID
  async getCaseById(
    caseId: string,
    userId: string,
    userRole: string
  ): Promise<Case> {
    try {
      let query: FilterQuery<Case>;
      // Build query to find case where user's role is in currentRoles and user is assigned to that role
      if (userRole === 'collector') {
        query = {
          caseId,
        };
      } else {
        query = {
          caseId,
          currentRoles: { $in: [userRole] },
        };

        // Add user-specific query based on role
        const roleField = `roleUserMap.${userRole}`;
        query[roleField] = userId;
      }

      console.log(query);

      const caseDoc = await CaseModel.findOne(query)
        .populate('documents.fileId', 'filename originalName mimetype')
        .populate('paymentId', 'status amount remark')
        .lean();

      if (!caseDoc) {
        throw new APIError({
          STATUS: 404,
          TITLE: 'Case Not Found',
          MESSAGE: 'Case not found',
        });
      }

      return caseDoc;
    } catch (error) {
      logger.error('Error getting case by ID:', error);
      throw error;
    }
  }

  // Update case workflow
  async updateCaseWorkflow(
    caseId: string,
    workflowAction: WorkflowAction,
    userId: string,
    userRole: string
  ): Promise<Case> {
    try {
      // Build query to find case where user's role is in currentRoles and user is assigned to that role
      const query: any = {
        _id: caseId,
        currentRoles: { $in: [userRole] },
      };

      // Add user-specific query based on role
      const roleField = `roleUserMap.${userRole}`;
      query[roleField] = userId;

      const caseDoc = await CaseModel.findOne(query);
      if (!caseDoc) {
        throw new APIError({
          STATUS: 404,
          TITLE: 'Case Not Found',
          MESSAGE: 'Case not found',
        });
      }

      const { action, remark, userId: actionUserId } = workflowAction;
      let newStage = caseDoc.stage;
      let newStatus = caseDoc.status;
      let newDocuments = [...caseDoc.documents];
      let newCurrentRoles = [...caseDoc.currentRoles];
      let newRemarks = [...caseDoc.remarks];

      // Get valid actions based on case type
      const allowedActions = this.getValidActions(
        caseDoc.stage,
        userRole,
        caseDoc.caseType
      );
      if (!allowedActions.includes(action)) {
        throw new APIError({
          STATUS: 403,
          TITLE: 'Action Not Allowed',
          MESSAGE: `Action '${action}' is not allowed for role '${userRole}' in stage '${caseDoc.stage}' for ${caseDoc.caseType} cases. Allowed actions: ${allowedActions.join(', ')}`,
        });
      }

      // Handle workflow transitions based on action and current stage
      switch (caseDoc.stage) {
        case 'created':
          if (action === 'forward') {
            newStage = 'doc_upload';
            newCurrentRoles = ['tehsildar', 'thana-incharge'];
            newRemarks.push({
              stage: 1,
              remark: 'Case forwarded to document upload',
              userId: actionUserId,
              date: new Date(),
            });
          }
          break;

        case 'doc_upload':
          if (action === 'forward') {
            // Check if all required documents are uploaded
            if (caseDoc.documents.length < 3) {
              throw new APIError({
                STATUS: 400,
                TITLE: 'Incomplete Documents',
                MESSAGE:
                  'All three required documents must be uploaded before proceeding',
              });
            }

            // Check if all required document types are present
            const uploadedTypes = caseDoc.documents.map((doc: any) => doc.type);
            const requiredTypes = [
              'patwari-inspection',
              'postmortem-report',
              'inspection-report',
            ];
            const missingTypes = requiredTypes.filter(
              (type) => !uploadedTypes.includes(type)
            );

            if (missingTypes.length > 0) {
              throw new APIError({
                STATUS: 400,
                TITLE: 'Missing Required Documents',
                MESSAGE: `Missing required document types: ${missingTypes.join(', ')}`,
              });
            }

            newStage = 'sdm_review';
            newCurrentRoles = ['sdm'];
            newRemarks.push({
              stage: 2,
              remark: 'Documents uploaded, forwarded to SDM review',
              userId: actionUserId,
              date: new Date(),
            });
          }
          break;

        case 'sdm_review':
          if (action === 'approve') {
            newStage = 'rahat_shakha_review';
            newCurrentRoles = ['rahat-shakha'];
            newRemarks.push({
              stage: 3,
              remark: 'Approved by SDM',
              userId: actionUserId,
              date: new Date(),
            });
          } else if (action === 'reject') {
            newStage = 'doc_upload';
            newCurrentRoles = ['tehsildar', 'thana-incharge'];
            newDocuments = [];
            newStatus = 'pending';
            newRemarks.push({
              stage: 3,
              remark: remark || 'Rejected by SDM',
              userId: actionUserId,
              date: new Date(),
            });
          }
          break;

        case 'rahat_shakha_review':
          if (action === 'approve') {
            // For hit-and-run, skip OIC and go to additional_collector_review
            if (caseDoc.caseType === 'hit-and-run') {
              newStage = 'additional_collector_review';
              newCurrentRoles = ['additional-collector'];
            } else {
              newStage = 'oic_review';
              newCurrentRoles = ['oic'];
            }
            newRemarks.push({
              stage: 4,
              remark: 'Approved by Rahat Shakha',
              userId: actionUserId,
              date: new Date(),
            });
          } else if (action === 'reject') {
            newStage = 'sdm_review';
            newCurrentRoles = ['sdm'];
            newStatus = 'pending';
            newRemarks.push({
              stage: 4,
              remark: remark || 'Rejected by Rahat Shakha',
              userId: actionUserId,
              date: new Date(),
            });
          }
          break;

        case 'oic_review':
          if (action === 'approve') {
            newStage = 'additional_collector_review';
            newCurrentRoles = ['additional-collector'];
            newRemarks.push({
              stage: 5,
              remark: 'Approved by OIC',
              userId: actionUserId,
              date: new Date(),
            });
          } else if (action === 'reject') {
            newStage = 'rahat_shakha_review';
            newCurrentRoles = ['rahat-shakha'];
            newStatus = 'pending';
            newRemarks.push({
              stage: 5,
              remark: remark || 'Rejected by OIC',
              userId: actionUserId,
              date: new Date(),
            });
          }
          break;

        case 'additional_collector_review':
          if (action === 'approve') {
            newStage = 'collector_approval';
            newCurrentRoles = ['collector'];
            newRemarks.push({
              stage: 6,
              remark: 'Approved by Additional Collector',
              userId: actionUserId,
              date: new Date(),
            });
          } else if (action === 'reject') {
            newStage = 'oic_review';
            newCurrentRoles = ['oic'];
            newStatus = 'pending';
            newRemarks.push({
              stage: 6,
              remark: remark || 'Rejected by Additional Collector',
              userId: actionUserId,
              date: new Date(),
            });
          }
          break;

        case 'collector_approval':
          if (action === 'approve') {
            if (caseDoc.caseType === 'hit-and-run') {
              // Hit-and-run cases go directly to closed
              newStage = 'closed';
              newStatus = 'closed';
              newCurrentRoles = ['tehsildar'];
              newRemarks.push({
                stage: 6,
                remark: 'Approved by Collector - Case closed automatically',
                userId: actionUserId,
                date: new Date(),
              });
            } else {
              // Unnatural death cases go to additional_collector_2
              newStage = 'additional_collector_2';
              newCurrentRoles = ['additional-collector'];
              newRemarks.push({
                stage: 7,
                remark: 'OBEY order issued',
                userId: actionUserId,
                date: new Date(),
              });
            }
          } else if (action === 'reject') {
            if (caseDoc.caseType === 'hit-and-run') {
              newStage = 'additional_collector_review';
              newCurrentRoles = ['additional-collector'];
            } else {
              newStage = 'additional_collector_review';
              newCurrentRoles = ['additional-collector'];
            }
            newStatus = 'pending';
            newRemarks.push({
              stage: caseDoc.caseType === 'hit-and-run' ? 6 : 7,
              remark: remark || 'Rejected by Collector',
              userId: actionUserId,
              date: new Date(),
            });
          } else if (action === 'terminate') {
            newStage = 'terminated';
            newStatus = 'terminated';
            newCurrentRoles = ['tehsildar'];
            newRemarks.push({
              stage: caseDoc.caseType === 'hit-and-run' ? 6 : 7,
              remark: remark || 'Terminated by Collector',
              userId: actionUserId,
              date: new Date(),
            });
          }
          break;

        case 'additional_collector_2':
          if (action === 'release_notice') {
            newStage = 'closed';
            newStatus = 'pending';
            newCurrentRoles = ['tehsildar'];
            newRemarks.push({
              stage: 8,
              remark: 'Notice released',
              userId: actionUserId,
              date: new Date(),
            });
          }
          break;

        case 'closed':
          throw new APIError({
            STATUS: 400,
            TITLE: 'Case Already Closed',
            MESSAGE: 'Cannot perform actions on a closed case',
          });

        default:
          throw new APIError({
            STATUS: 400,
            TITLE: 'Invalid Stage',
            MESSAGE: 'Invalid case stage for workflow action',
          });
      }

      // Update case
      const updatedCase = await CaseModel.findByIdAndUpdate(
        caseId,
        {
          stage: newStage,
          status: newStatus,
          currentRoles: newCurrentRoles,
          documents: newDocuments,
          remarks: newRemarks,
        },
        { new: true }
      ).populate('documents paymentId');

      if (!updatedCase) {
        throw new APIError({
          STATUS: 404,
          TITLE: 'Case Not Found',
          MESSAGE: 'Case not found',
        });
      }

      logger.info(
        `Case ${caseId} workflow updated: ${caseDoc.stage} -> ${newStage} by ${userRole}`
      );

      return updatedCase;
    } catch (error) {
      logger.error('Error updating case workflow:', error);
      throw error;
    }
  }

  // Upload documents to case
  async uploadDocuments(
    caseId: string,
    documents: DocumentUpload[],
    userId: string,
    userRole: string
  ): Promise<Case> {
    try {
      // Build query to find case where user's role is in currentRoles and user is assigned to that role
      const query: any = {
        _id: caseId,
        currentRoles: { $in: [userRole] },
      };

      // Add user-specific query based on role
      const roleField = `roleUserMap.${userRole}`;
      query[roleField] = userId;

      const caseDoc = await CaseModel.findOne(query);
      if (!caseDoc) {
        throw new APIError({
          STATUS: 404,
          TITLE: 'Case Not Found',
          MESSAGE: 'Case not found',
        });
      }

      // Validate case is in doc_upload stage
      if (caseDoc.stage !== 'doc_upload') {
        throw new APIError({
          STATUS: 400,
          TITLE: 'Invalid Stage',
          MESSAGE: 'Documents can only be uploaded in doc_upload stage',
        });
      }

      // Validate user can upload documents
      if (!['tehsildar', 'thana-incharge'].includes(userRole)) {
        throw new APIError({
          STATUS: 403,
          TITLE: 'Permission Denied',
          MESSAGE: 'Only tehsildars and thana-incharges can upload documents',
        });
      }

      // Validate document types
      const validTypes = [
        'patwari-inspection',
        'postmortem-report',
        'inspection-report',
      ];
      const uploadedTypes = documents.map((doc) => doc.documentType);
      const uniqueTypes = [...new Set(uploadedTypes)];

      if (uniqueTypes.length !== documents.length) {
        throw new APIError({
          STATUS: 400,
          TITLE: 'Duplicate Document Types',
          MESSAGE: 'Each document type can only be uploaded once',
        });
      }

      // Validate file IDs exist
      const fileIds = documents.map((doc) => doc.fileId);
      const existingFiles = await FileModel.find({ _id: { $in: fileIds } });
      if (existingFiles.length !== fileIds.length) {
        throw new APIError({
          STATUS: 400,
          TITLE: 'Invalid File IDs',
          MESSAGE: 'One or more file IDs are invalid',
        });
      }

      // Add documents to case
      const newDocuments = [
        ...caseDoc.documents,
        ...documents.map((doc) => ({
          fileId: doc.fileId,
          type: doc.documentType,
        })),
      ];
      const newRemarks = [...caseDoc.remarks];

      // Add remarks for each document upload
      documents.forEach((doc) => {
        const documentTypeName = {
          'patwari-inspection': 'Patwari Inspection',
          'postmortem-report': 'Postmortem Report',
          'inspection-report': 'Inspection Report',
        }[doc.documentType];

        newRemarks.push({
          stage: 2,
          remark: `Uploaded ${documentTypeName}`,
          userId: doc.uploadedBy,
          date: new Date(),
        });
      });

      // Update case
      const updatedCase = await CaseModel.findByIdAndUpdate(
        caseId,
        {
          documents: newDocuments,
          remarks: newRemarks,
        },
        { new: true }
      ).populate('documents.fileId paymentId');

      if (!updatedCase) {
        throw new APIError({
          STATUS: 404,
          TITLE: 'Case Not Found',
          MESSAGE: 'Case not found',
        });
      }

      logger.info(
        `Documents uploaded to case ${caseId}: ${documents.length} documents`
      );

      return updatedCase;
    } catch (error) {
      logger.error('Error uploading documents:', error);
      throw error;
    }
  }

  // Close case and create payment
  async closeCase(
    caseId: string,
    paymentDetails: {
      amount: number;
      remark?: string;
      paymentMethod?: PaymentMethod;
      beneficiaryDetails?: {
        name: string;
        accountNumber?: string;
        bankName?: string;
        ifscCode?: string;
      };
    },
    userId: string,
    userRole: string
  ): Promise<Case> {
    try {
      // Build query to find case where user's role is in currentRoles and user is assigned to that role
      const query: any = {
        _id: caseId,
        currentRoles: { $in: [userRole] },
      };

      // Add user-specific query based on role
      const roleField = `roleUserMap.${userRole}`;
      query[roleField] = userId;

      const caseDoc = await CaseModel.findOne(query);
      if (!caseDoc) {
        throw new APIError({
          STATUS: 404,
          TITLE: 'Case Not Found',
          MESSAGE: 'Case not found',
        });
      }

      // Validate case is in closed stage
      if (caseDoc.stage !== 'closed') {
        throw new APIError({
          STATUS: 400,
          TITLE: 'Invalid Stage',
          MESSAGE: 'Case must be in closed stage to finalize',
        });
      }

      // Validate user can close case
      if (userRole !== 'tehsildar') {
        throw new APIError({
          STATUS: 403,
          TITLE: 'Permission Denied',
          MESSAGE: 'Only tehsildars can close cases',
        });
      }

      // Validate beneficiary details
      if (!paymentDetails.beneficiaryDetails?.name) {
        throw new APIError({
          STATUS: 400,
          TITLE: 'Missing Beneficiary Details',
          MESSAGE: 'Beneficiary name is required',
        });
      }

      // Validate bank details for bank transfers
      if (paymentDetails.paymentMethod === 'bank_transfer') {
        if (
          !paymentDetails.beneficiaryDetails.accountNumber ||
          !paymentDetails.beneficiaryDetails.bankName ||
          !paymentDetails.beneficiaryDetails.ifscCode
        ) {
          throw new APIError({
            STATUS: 400,
            TITLE: 'Missing Bank Details',
            MESSAGE:
              'Account number, bank name, and IFSC code are required for bank transfers',
          });
        }
      }

      // Create payment with provided details
      const paymentData: CreatePayment = {
        status: 'completed',
        amount: paymentDetails.amount,
        remark: paymentDetails.remark || `Payment for case ${caseDoc.caseId}`,
        processedBy: userId,
        paymentMethod: paymentDetails.paymentMethod as PaymentMethod,
        beneficiaryDetails: paymentDetails.beneficiaryDetails,
      };

      const payment = await PaymentModel.create(paymentData);

      // Update case with payment ID and final status
      const updatedCase = await CaseModel.findByIdAndUpdate(
        caseId,
        {
          paymentId: payment._id,
          status: 'closed',
          remarks: [
            ...caseDoc.remarks,
            {
              stage: 9,
              remark: `Case closed and payment of ₹${paymentDetails.amount.toLocaleString('en-IN')} processed. ${paymentDetails.remark || ''}`,
              userId,
              date: new Date(),
            },
          ],
        },
        { new: true }
      ).populate('documents paymentId');

      logger.info(
        `Case ${caseId} closed and payment created: ${payment._id} for ₹${paymentDetails.amount}`
      );

      if (!updatedCase) {
        throw new APIError({
          STATUS: 404,
          TITLE: 'Case Not Found',
          MESSAGE: 'Case not found',
        });
      }

      return updatedCase;
    } catch (error) {
      logger.error('Error closing case:', error);
      throw error;
    }
  }

  // Get case statistics
  async getCaseStatistics(userId: string, userRole: string): Promise<any> {
    try {
      const stats = await CaseModel.aggregate([
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            pending: {
              $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] },
            },
            approved: {
              $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] },
            },
            rejected: {
              $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] },
            },
            closed: {
              $sum: { $cond: [{ $eq: ['$status', 'closed'] }, 1, 0] },
            },
            byStage: {
              $push: {
                stage: '$stage',
                count: 1,
              },
            },
          },
        },
      ]);

      return (
        stats[0] || {
          total: 0,
          pending: 0,
          approved: 0,
          rejected: 0,
          closed: 0,
          byStage: [],
        }
      );
    } catch (error) {
      logger.error('Error getting case statistics:', error);
      throw error;
    }
  }

  // Get valid actions for a specific stage and role based on case type
  getValidActions(
    stage: string,
    userRole: string,
    caseType: string = 'unnatural-death'
  ): string[] {
    if (caseType === 'hit-and-run') {
      return this.getHitAndRunValidActions(stage, userRole);
    }

    return this.getUnnaturalDeathValidActions(stage, userRole);
  }

  // Get valid actions for unnatural death cases
  private getUnnaturalDeathValidActions(
    stage: string,
    userRole: string
  ): string[] {
    const validActionsByStageAndRole: Record<
      string,
      Record<string, string[]>
    > = {
      created: {
        tehsildar: ['forward'],
      },
      doc_upload: {
        tehsildar: ['forward'],
        'thana-incharge': ['forward'],
      },
      sdm_review: {
        sdm: ['approve', 'reject'],
      },
      rahat_shakha_review: {
        'rahat-shakha': ['approve', 'reject'],
      },
      oic_review: {
        oic: ['approve', 'reject'],
      },
      additional_collector_review: {
        'additional-collector': ['approve', 'reject'],
      },
      collector_approval: {
        collector: ['approve', 'reject', 'terminate'],
      },
      additional_collector_2: {
        'additional-collector': ['release_notice'],
      },
      closed: {
        tehsildar: [], // No actions allowed in closed stage
      },
    };

    return validActionsByStageAndRole[stage]?.[userRole] || [];
  }

  // Get valid actions for hit-and-run cases
  private getHitAndRunValidActions(stage: string, userRole: string): string[] {
    const validActionsByStageAndRole: Record<
      string,
      Record<string, string[]>
    > = {
      created: {
        tehsildar: ['forward'],
      },
      doc_upload: {
        tehsildar: ['forward'],
        'thana-incharge': ['forward'],
      },
      sdm_review: {
        sdm: ['approve', 'reject'],
      },
      rahat_shakha_review: {
        'rahat-shakha': ['approve', 'reject'],
      },
      additional_collector_review: {
        'additional-collector': ['approve', 'reject'],
      },
      collector_approval: {
        collector: ['approve', 'reject', 'terminate'],
      },
      closed: {
        tehsildar: [], // No actions allowed in closed stage
      },
      terminated: {
        tehsildar: [], // No actions allowed in terminated stage
      },
    };

    return validActionsByStageAndRole[stage]?.[userRole] || [];
  }

  // Get case workflow status with available actions
  async getCaseWorkflowStatus(
    caseId: string,
    userId: string,
    userRole: string
  ): Promise<{
    caseId: string;
    stage: string;
    status: string;
    currentRoles: string[];
    availableActions: string[];
    nextStage?: string;
    canProceed: boolean;
  }> {
    try {
      // Build query to find case where user's role is in currentRoles and user is assigned to that role
      const query: any = {
        _id: caseId,
        currentRoles: { $in: [userRole] },
      };

      // Add user-specific query based on role
      const roleField = `roleUserMap.${userRole}`;
      query[roleField] = userId;

      const caseDoc = await CaseModel.findOne(query);
      if (!caseDoc) {
        throw new APIError({
          STATUS: 404,
          TITLE: 'Case Not Found',
          MESSAGE: 'Case not found',
        });
      }

      const availableActions = this.getValidActions(
        caseDoc.stage,
        userRole,
        caseDoc.caseType
      );

      // Determine next stage based on current stage and case type
      const getNextStageMap = (caseType: string): Record<string, string> => {
        if (caseType === 'hit-and-run') {
          return {
            created: 'doc_upload',
            doc_upload: 'sdm_review',
            sdm_review: 'rahat_shakha_review',
            rahat_shakha_review: 'additional_collector_review',
            additional_collector_review: 'collector_approval',
            collector_approval: 'closed',
            closed: 'closed',
            terminated: 'terminated',
          };
        } else {
          return {
            created: 'doc_upload',
            doc_upload: 'sdm_review',
            sdm_review: 'rahat_shakha_review',
            rahat_shakha_review: 'oic_review',
            oic_review: 'additional_collector_review',
            additional_collector_review: 'collector_approval',
            collector_approval: 'additional_collector_2',
            additional_collector_2: 'closed',
            closed: 'closed',
            terminated: 'terminated',
          };
        }
      };

      const nextStageMap = getNextStageMap(caseDoc.caseType);

      return {
        caseId: caseDoc.caseId,
        stage: caseDoc.stage,
        status: caseDoc.status,
        currentRoles: caseDoc.currentRoles,
        availableActions,
        nextStage: nextStageMap[caseDoc.stage],
        canProceed: availableActions.length > 0 && caseDoc.stage !== 'closed',
      };
    } catch (error) {
      logger.error('Error getting case workflow status:', error);
      throw error;
    }
  }

  // Get cases ready to be closed for tehsildars
  async getCasesReadyToClose(
    userId: string,
    userRole: string,
    options: {
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    } = {}
  ): Promise<PaginatedResult<Case>> {
    try {
      const {
        page = 1,
        limit = 10,
        sortBy = 'createdAt',
        sortOrder = 'desc',
      } = options;
      const skip = (page - 1) * limit;
      const sort: any = {};
      sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

      // Validate user role
      if (userRole !== 'tehsildar') {
        throw new APIError({
          STATUS: 403,
          TITLE: 'Permission Denied',
          MESSAGE: 'Only tehsildars can view cases ready to be closed',
        });
      }

      // Build query to find cases that are in closed stage and assigned to the tehsildar
      const query: any = {
        stage: 'closed',
        status: 'pending', // Cases that haven't been closed yet
        'roleUserMap.tehsildar': userId, // Only cases assigned to this tehsildar
      };

      const [cases, total] = await Promise.all([
        CaseModel.find(query)
          .populate('documents.fileId', 'filename originalName mimetype')
          .populate('paymentId', 'status amount remark')
          .populate('roleUserMap.thana-incharge', 'name email')
          .populate('roleUserMap.sdm', 'name email')
          .populate('roleUserMap.rahat-shakha', 'name email')
          .populate('roleUserMap.oic', 'name email')
          .populate('roleUserMap.additional-collector', 'name email')
          .populate('roleUserMap.collector', 'name email')
          .sort(sort)
          .skip(skip)
          .limit(limit)
          .lean(),
        CaseModel.countDocuments(query),
      ]);

      return {
        docs: cases,
        totalDocs: total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        nextPage: page < Math.ceil(total / limit),
        prevPage: page > 1,
      };
    } catch (error) {
      logger.error('Error getting cases ready to close:', error);
      throw error;
    }
  }
}
