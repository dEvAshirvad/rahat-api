# Frontend Integration Guide - Case Management System

## Overview

This guide provides comprehensive instructions for frontend developers to integrate with the Project Rahat Case Management API. The system manages financial assistance cases through a 9-stage workflow with role-based access control and PDF generation capabilities.

## Base Configuration

### API Base URL

```typescript
const API_BASE_URL = 'http://localhost:3001/api/v1';
const CASES_API = `${API_BASE_URL}/cases`;
```

### Authentication

All API calls require authentication. Include the session token in cookies or use the appropriate authentication method.

```typescript
// Example with fetch
const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
  const response = await fetch(url, {
    ...options,
    credentials: 'include', // Include cookies
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  return response;
};
```

## Core Data Types

### Case Interface

```typescript
interface Case {
  caseId: string;
  roleUserMap: {
    tehsildar?: string;
    'thana-incharge'?: string;
    sdm?: string;
    'rahat-shakha'?: string;
    oic?: string;
    'additional-collector'?: string;
    collector?: string;
  };
  victim: {
    name: string;
    dob: Date;
    dod: Date;
    address: string;
    description: string;
    relative: {
      name: string;
      contact: string;
      relation: string;
    };
  };
  stage:
    | 'created'
    | 'doc_upload'
    | 'sdm_review'
    | 'rahat_shakha_review'
    | 'oic_review'
    | 'additional_collector_review'
    | 'collector_approval'
    | 'additional_collector_2'
    | 'closed';
  status: 'pending' | 'approved' | 'rejected' | 'closed';
  currentRoles: string[];
  documents: string[];
  paymentId?: string;
  remarks: Array<{
    stage: number;
    remark: string;
    userId: string;
    date: Date;
  }>;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}
```

### Workflow Action Interface

```typescript
interface WorkflowAction {
  action: 'forward' | 'approve' | 'reject' | 'terminate' | 'release_notice';
  remark?: string;
}
```

### Document Upload Interface

```typescript
interface DocumentUpload {
  fileId: string;
  documentType:
    | 'patwari-inspection'
    | 'postmortem-report'
    | 'inspection-report';
}
```

## API Integration Functions

### 1. Case Management

#### Create Case

```typescript
const createCase = async (
  caseData: CreateCase,
  thanaInchargeId: string
): Promise<Case> => {
  const response = await fetchWithAuth(`${CASES_API}`, {
    method: 'POST',
    body: JSON.stringify({
      ...caseData,
      thanaInchargeId,
    }),
  });

  if (!response.ok) {
    throw new Error('Failed to create case');
  }

  return response.json();
};
```

#### Get All Cases (Collectors Only)

```typescript
const getAllCases = async (
  options: {
    stage?: string;
    status?: string;
    createdBy?: string;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  } = {}
): Promise<{
  docs: Case[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}> => {
  const params = new URLSearchParams();
  Object.entries(options).forEach(([key, value]) => {
    if (value !== undefined) params.append(key, String(value));
  });

  const response = await fetchWithAuth(`${CASES_API}?${params}`);

  if (!response.ok) {
    throw new Error('Failed to fetch cases');
  }

  return response.json();
};
```

#### Get My Pending Cases

```typescript
const getMyPendingCases = async (
  options: {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  } = {}
): Promise<PaginatedResult<Case>> => {
  const params = new URLSearchParams();
  Object.entries(options).forEach(([key, value]) => {
    if (value !== undefined) params.append(key, String(value));
  });

  const response = await fetchWithAuth(`${CASES_API}/my-pending?${params}`);

  if (!response.ok) {
    throw new Error('Failed to fetch pending cases');
  }

  const result = await response.json();
  return result.data;
};
```

#### Get Cases Ready to Close (Tehsildars Only)

```typescript
const getCasesReadyToClose = async (
  options: {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  } = {}
): Promise<PaginatedResult<Case>> => {
  const params = new URLSearchParams();
  Object.entries(options).forEach(([key, value]) => {
    if (value !== undefined) params.append(key, String(value));
  });

  const response = await fetchWithAuth(`${CASES_API}/ready-to-close?${params}`);

  if (!response.ok) {
    throw new Error('Failed to fetch cases ready to close');
  }

  const result = await response.json();
  return result.data;
};
```

#### Get Case by ID

```typescript
const getCaseById = async (caseId: string): Promise<Case> => {
  const response = await fetchWithAuth(`${CASES_API}/${caseId}`);

  if (!response.ok) {
    throw new Error('Failed to fetch case');
  }

  const result = await response.json();
  return result.data;
};
```

#### Get Case Workflow Status

```typescript
const getCaseWorkflowStatus = async (
  caseId: string
): Promise<{
  caseId: string;
  stage: string;
  status: string;
  currentRoles: string[];
  availableActions: string[];
  nextStage?: string;
  canProceed: boolean;
}> => {
  const response = await fetchWithAuth(
    `${CASES_API}/${caseId}/workflow/status`
  );

  if (!response.ok) {
    throw new Error('Failed to fetch workflow status');
  }

  const result = await response.json();
  return result.data;
};
```

#### Update Case Workflow

```typescript
const updateCaseWorkflow = async (
  caseId: string,
  workflowAction: WorkflowAction
): Promise<Case> => {
  const response = await fetchWithAuth(`${CASES_API}/${caseId}/workflow`, {
    method: 'PUT',
    body: JSON.stringify(workflowAction),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to update workflow');
  }

  const result = await response.json();
  return result.data;
};
```

#### Upload Documents

```typescript
const uploadDocuments = async (
  caseId: string,
  documents: DocumentUpload[]
): Promise<Case> => {
  const response = await fetchWithAuth(`${CASES_API}/${caseId}/documents`, {
    method: 'POST',
    body: JSON.stringify({ documents }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to upload documents');
  }

  const result = await response.json();
  return result.data;
};
```

#### Close Case

```typescript
const closeCase = async (
  caseId: string,
  paymentDetails: {
    amount: number;
    remark?: string;
    paymentMethod?: 'bank_transfer' | 'cash' | 'cheque' | 'online';
    beneficiaryDetails: {
      name: string;
      accountNumber?: string;
      bankName?: string;
      ifscCode?: string;
    };
  }
): Promise<Case> => {
  const response = await fetchWithAuth(`${CASES_API}/${caseId}/close`, {
    method: 'POST',
    body: JSON.stringify(paymentDetails),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to close case');
  }

  const result = await response.json();
  return result.data;
};
```

### 2. PDF Generation

#### Generate Case PDF

```typescript
const generateCasePDF = async (caseId: string): Promise<Blob> => {
  const response = await fetchWithAuth(`${CASES_API}/${caseId}/pdf`, {
    headers: {
      Accept: 'application/pdf',
    },
  });

  if (!response.ok) {
    throw new Error('Failed to generate PDF');
  }

  return response.blob();
};

// Usage: Download PDF
const downloadCasePDF = async (caseId: string) => {
  try {
    const blob = await generateCasePDF(caseId);
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `case-${caseId}.pdf`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  } catch (error) {
    console.error('Error downloading PDF:', error);
  }
};
```

#### Generate Final Case PDF

```typescript
const generateFinalCasePDF = async (caseId: string): Promise<Blob> => {
  const response = await fetchWithAuth(`${CASES_API}/${caseId}/final-pdf`, {
    headers: {
      Accept: 'application/pdf',
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to generate final PDF');
  }

  return response.blob();
};
```

### 3. Utility Functions

#### Get Workflow Stages Info

```typescript
const getWorkflowStages = async (): Promise<
  Array<{
    stage: number;
    name: string;
    description: string;
    roles: string[];
    actions: string[];
    nextStage?: string;
    rejectStage?: string;
    terminateStage?: string;
    requiredDocuments?: number;
    final?: boolean;
  }>
> => {
  const response = await fetchWithAuth(`${CASES_API}/workflow/stages`);

  if (!response.ok) {
    throw new Error('Failed to fetch workflow stages');
  }

  const result = await response.json();
  return result.data;
};
```

#### Get Document Types Info

```typescript
const getDocumentTypes = async (): Promise<
  Array<{
    type: string;
    name: string;
    description: string;
    required: boolean;
    uploadedBy: string;
  }>
> => {
  const response = await fetchWithAuth(`${CASES_API}/documents/types`);

  if (!response.ok) {
    throw new Error('Failed to fetch document types');
  }

  const result = await response.json();
  return result.data;
};
```

#### Get Case Statistics

```typescript
const getCaseStatistics = async (): Promise<{
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  closed: number;
  byStage: Array<{ stage: string; count: number }>;
}> => {
  const response = await fetchWithAuth(`${CASES_API}/stats/overview`);

  if (!response.ok) {
    throw new Error('Failed to fetch statistics');
  }

  const result = await response.json();
  return result.data;
};
```

## UI Components Structure

### 1. Case List Component

```typescript
interface CaseListProps {
  userRole: string;
  showAllCases?: boolean; // true for collectors, false for others
}

const CaseList: React.FC<CaseListProps> = ({
  userRole,
  showAllCases = false,
}) => {
  const [cases, setCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  const fetchCases = async () => {
    setLoading(true);
    try {
      if (showAllCases) {
        const result = await getAllCases({
          page: pagination.page,
          limit: pagination.limit,
        });
        setCases(result.docs);
        setPagination((prev) => ({
          ...prev,
          total: result.total,
          totalPages: result.totalPages,
        }));
      } else {
        const result = await getMyPendingCases({
          page: pagination.page,
          limit: pagination.limit,
        });
        setCases(result);
      }
    } catch (error) {
      console.error('Error fetching cases:', error);
    } finally {
      setLoading(false);
    }
  };

  // ... rest of component logic
};
```

### 2. Case Detail Component

```typescript
interface CaseDetailProps {
  caseId: string;
  onClose?: () => void;
}

const CaseDetail: React.FC<CaseDetailProps> = ({ caseId, onClose }) => {
  const [caseData, setCaseData] = useState<Case | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCase = async () => {
      setLoading(true);
      try {
        const data = await getCaseById(caseId);
        setCaseData(data);
      } catch (err) {
        setError(handleApiError(err));
      } finally {
        setLoading(false);
      }
    };

    fetchCase();
  }, [caseId]);

  if (loading) return <div>Loading case details...</div>;
  if (error) return <div>Error: {error}</div>;
  if (!caseData) return <div>Case not found</div>;

  return (
    <div className="case-detail">
      <h2>Case: {caseData.caseId}</h2>
      <div className="case-info">
        <p><strong>Stage:</strong> {caseData.stage}</p>
        <p><strong>Status:</strong> {caseData.status}</p>
        <p><strong>Victim:</strong> {caseData.victim.name}</p>
      </div>

      <div className="documents">
        <h3>Documents</h3>
        {caseData.documents.map((doc, index) => (
          <div key={index} className="document">
            <span>{doc.type}</span>
            {doc.fileId && typeof doc.fileId === 'object' && (
              <a href={`/files/${doc.fileId._id}`} target="_blank">
                {doc.fileId.originalName || doc.fileId.filename}
              </a>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
```

### 3. Cases Ready to Close Component (Tehsildars)

```typescript
interface CasesReadyToCloseProps {
  userRole: string;
}

const CasesReadyToClose: React.FC<CasesReadyToCloseProps> = ({ userRole }) => {
  const [cases, setCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  const fetchCases = async (page = 1) => {
    if (userRole !== 'tehsildar') return;

    setLoading(true);
    try {
      const result = await getCasesReadyToClose({
        page,
        limit: pagination.limit,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      });
      setCases(result.docs);
      setPagination(prev => ({
        ...prev,
        page: result.page,
        total: result.totalDocs,
        totalPages: result.totalPages,
      }));
    } catch (error) {
      console.error('Failed to fetch cases ready to close:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCases();
  }, [userRole]);

  const handleCloseCase = async (caseId: string) => {
    // This would open a payment form modal
    // Implementation depends on your UI framework
    console.log('Closing case:', caseId);
  };

  if (userRole !== 'tehsildar') {
    return <div>Access denied. Only tehsildars can view this section.</div>;
  }

  return (
    <div className="cases-ready-to-close">
      <h2>Cases Ready to Close</h2>
      {loading ? (
        <div>Loading cases...</div>
      ) : (
        <>
          <div className="cases-list">
            {cases.map((caseItem) => (
              <div key={caseItem.caseId} className="case-card">
                <div className="case-header">
                  <h3>{caseItem.caseId}</h3>
                  <span className="stage-badge">{caseItem.stage}</span>
                </div>
                <div className="case-info">
                  <p><strong>Victim:</strong> {caseItem.victim.name}</p>
                  <p><strong>Created:</strong> {new Date(caseItem.createdAt).toLocaleDateString()}</p>
                  <p><strong>Documents:</strong> {caseItem.documents.length}/3</p>
                </div>
                <div className="case-actions">
                  <button
                    onClick={() => handleCloseCase(caseItem.caseId)}
                    className="btn-primary"
                  >
                    Process Payment & Close
                  </button>
                </div>
              </div>
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="pagination">
              <button
                onClick={() => fetchCases(pagination.page - 1)}
                disabled={pagination.page <= 1}
              >
                Previous
              </button>
              <span>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                onClick={() => fetchCases(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
```

### 3. Document Upload Component

```typescript
interface DocumentUploadProps {
  caseId: string;
  onUploadSuccess: () => void;
}

const DocumentUpload: React.FC<DocumentUploadProps> = ({
  caseId,
  onUploadSuccess,
}) => {
  const [documents, setDocuments] = useState<DocumentUpload[]>([]);
  const [uploading, setUploading] = useState(false);

  const handleFileUpload = async (file: File, documentType: string) => {
    try {
      // First upload file to files API
      const formData = new FormData();
      formData.append('file', file);
      formData.append('uploadedFor', documentType);
      formData.append('entityType', documentType);
      formData.append('description', `${documentType} for case ${caseId}`);
      formData.append('tags', 'rahat,case');
      formData.append('isPublic', 'true');

      const fileResponse = await fetchWithAuth(`${API_BASE_URL}/files/upload`, {
        method: 'POST',
        body: formData,
      });

      if (!fileResponse.ok) {
        throw new Error('Failed to upload file');
      }

      const fileResult = await fileResponse.json();
      const fileId = fileResult.data._id;

      // Then link document to case
      await uploadDocuments(caseId, [
        {
          fileId,
          documentType: documentType as any,
        },
      ]);

      onUploadSuccess();
    } catch (error) {
      console.error('Error uploading document:', error);
    }
  };

  // ... rest of component logic
};
```

### 4. Workflow Actions Component

```typescript
interface WorkflowActionsProps {
  availableActions: string[];
  onAction: (action: string, remark?: string) => void;
  disabled?: boolean;
}

const WorkflowActions: React.FC<WorkflowActionsProps> = ({
  availableActions,
  onAction,
  disabled = false
}) => {
  const [remark, setRemark] = useState('');
  const [selectedAction, setSelectedAction] = useState<string>('');

  const handleAction = () => {
    if (selectedAction) {
      onAction(selectedAction, remark);
      setRemark('');
      setSelectedAction('');
    }
  };

  return (
    <div className="workflow-actions">
      <select
        value={selectedAction}
        onChange={(e) => setSelectedAction(e.target.value)}
        disabled={disabled}
      >
        <option value="">Select Action</option>
        {availableActions.map(action => (
          <option key={action} value={action}>
            {action.charAt(0).toUpperCase() + action.slice(1)}
          </option>
        ))}
      </select>

      {selectedAction && (
        <textarea
          placeholder="Add remark (optional)"
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
          disabled={disabled}
        />
      )}

      <button
        onClick={handleAction}
        disabled={!selectedAction || disabled}
      >
        Execute Action
      </button>
    </div>
  );
};
```

### 5. Payment Details Form Component

```typescript
interface PaymentDetailsFormProps {
  caseId: string;
  onPaymentSubmit: (paymentDetails: any) => void;
  onCancel: () => void;
}

const PaymentDetailsForm: React.FC<PaymentDetailsFormProps> = ({
  caseId,
  onPaymentSubmit,
  onCancel,
}) => {
  const [paymentDetails, setPaymentDetails] = useState({
    amount: 150000,
    remark: '',
    paymentMethod: 'bank_transfer' as const,
    beneficiaryDetails: {
      name: '',
      accountNumber: '',
      bankName: '',
      ifscCode: '',
    },
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!paymentDetails.amount || paymentDetails.amount < 150000) {
      newErrors.amount = 'Amount must be at least ₹1.5 lakh (150,000)';
    }

    if (!paymentDetails.beneficiaryDetails.name.trim()) {
      newErrors.beneficiaryName = 'Beneficiary name is required';
    }

    if (paymentDetails.paymentMethod === 'bank_transfer') {
      if (!paymentDetails.beneficiaryDetails.accountNumber.trim()) {
        newErrors.accountNumber = 'Account number is required for bank transfer';
      }
      if (!paymentDetails.beneficiaryDetails.bankName.trim()) {
        newErrors.bankName = 'Bank name is required for bank transfer';
      }
      if (!paymentDetails.beneficiaryDetails.ifscCode.trim()) {
        newErrors.ifscCode = 'IFSC code is required for bank transfer';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      onPaymentSubmit(paymentDetails);
    }
  };

  return (
    <div className="payment-details-form">
      <h3>Payment Details for Case Closure</h3>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="amount">Payment Amount (₹)</label>
          <input
            type="number"
            id="amount"
            value={paymentDetails.amount}
            onChange={(e) =>
              setPaymentDetails(prev => ({
                ...prev,
                amount: parseInt(e.target.value) || 0,
              }))
            }
            min="150000"
            step="1000"
            required
          />
          {errors.amount && <span className="error">{errors.amount}</span>}
          <small>Minimum amount: ₹1.5 lakh (150,000)</small>
        </div>

        <div className="form-group">
          <label htmlFor="paymentMethod">Payment Method</label>
          <select
            id="paymentMethod"
            value={paymentDetails.paymentMethod}
            onChange={(e) =>
              setPaymentDetails(prev => ({
                ...prev,
                paymentMethod: e.target.value as any,
              }))
            }
          >
            <option value="bank_transfer">Bank Transfer</option>
            <option value="cash">Cash</option>
            <option value="cheque">Cheque</option>
            <option value="online">Online Payment</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="remark">Payment Remark</label>
          <textarea
            id="remark"
            value={paymentDetails.remark}
            onChange={(e) =>
              setPaymentDetails(prev => ({
                ...prev,
                remark: e.target.value,
              }))
            }
            placeholder="Additional payment details or remarks"
          />
        </div>

        <div className="beneficiary-details">
          <h4>Beneficiary Details</h4>

          <div className="form-group">
            <label htmlFor="beneficiaryName">Beneficiary Name *</label>
            <input
              type="text"
              id="beneficiaryName"
              value={paymentDetails.beneficiaryDetails.name}
              onChange={(e) =>
                setPaymentDetails(prev => ({
                  ...prev,
                  beneficiaryDetails: {
                    ...prev.beneficiaryDetails,
                    name: e.target.value,
                  },
                }))
              }
              required
            />
            {errors.beneficiaryName && (
              <span className="error">{errors.beneficiaryName}</span>
            )}
          </div>

          {paymentDetails.paymentMethod === 'bank_transfer' && (
            <>
              <div className="form-group">
                <label htmlFor="accountNumber">Account Number *</label>
                <input
                  type="text"
                  id="accountNumber"
                  value={paymentDetails.beneficiaryDetails.accountNumber}
                  onChange={(e) =>
                    setPaymentDetails(prev => ({
                      ...prev,
                      beneficiaryDetails: {
                        ...prev.beneficiaryDetails,
                        accountNumber: e.target.value,
                      },
                    }))
                  }
                  required
                />
                {errors.accountNumber && (
                  <span className="error">{errors.accountNumber}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="bankName">Bank Name *</label>
                <input
                  type="text"
                  id="bankName"
                  value={paymentDetails.beneficiaryDetails.bankName}
                  onChange={(e) =>
                    setPaymentDetails(prev => ({
                      ...prev,
                      beneficiaryDetails: {
                        ...prev.beneficiaryDetails,
                        bankName: e.target.value,
                      },
                    }))
                  }
                  required
                />
                {errors.bankName && (
                  <span className="error">{errors.bankName}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="ifscCode">IFSC Code *</label>
                <input
                  type="text"
                  id="ifscCode"
                  value={paymentDetails.beneficiaryDetails.ifscCode}
                  onChange={(e) =>
                    setPaymentDetails(prev => ({
                      ...prev,
                      beneficiaryDetails: {
                        ...prev.beneficiaryDetails,
                        ifscCode: e.target.value,
                      },
                    }))
                  }
                  required
                />
                {errors.ifscCode && (
                  <span className="error">{errors.ifscCode}</span>
                )}
              </div>
            </>
          )}
        </div>

        <div className="form-actions">
          <button type="submit" className="btn-primary">
            Process Payment & Close Case
          </button>
          <button type="button" onClick={onCancel} className="btn-secondary">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};
```

## State Management

### Redux Store Structure (Example)

```typescript
interface CaseState {
  cases: Case[];
  currentCase: Case | null;
  workflowStatus: any;
  loading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Actions
const caseSlice = createSlice({
  name: 'cases',
  initialState,
  reducers: {
    setCases: (state, action) => {
      state.cases = action.payload;
    },
    setCurrentCase: (state, action) => {
      state.currentCase = action.payload;
    },
    setWorkflowStatus: (state, action) => {
      state.workflowStatus = action.payload;
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    },
    updatePagination: (state, action) => {
      state.pagination = { ...state.pagination, ...action.payload };
    },
  },
});
```

## Error Handling

### API Error Handler

```typescript
const handleApiError = (error: any): string => {
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  if (error.message) {
    return error.message;
  }
  return 'An unexpected error occurred';
};

// Usage in components
const handleWorkflowAction = async (action: string, remark?: string) => {
  try {
    setLoading(true);
    const updatedCase = await updateCaseWorkflow(caseId, { action, remark });
    setCaseData(updatedCase);
    toast.success('Workflow updated successfully');
  } catch (error) {
    const errorMessage = handleApiError(error);
    toast.error(errorMessage);
  } finally {
    setLoading(false);
  }
};
```

## Form Validation

### Case Creation Form

```typescript
import { z } from 'zod';

const caseSchema = z.object({
  victim: z.object({
    name: z.string().min(1, 'Name is required'),
    dob: z.string().min(1, 'Date of birth is required'),
    dod: z.string().min(1, 'Date of death is required'),
    address: z.string().min(1, 'Address is required'),
    description: z.string().min(1, 'Description is required'),
    relative: z.object({
      name: z.string().min(1, 'Relative name is required'),
      contact: z.string().min(10, 'Contact number must be at least 10 digits'),
      relation: z.string().min(1, 'Relation is required'),
    }),
  }),
  thanaInchargeId: z.string().min(1, 'Thana incharge is required'),
});

type CaseFormData = z.infer<typeof caseSchema>;

const CaseCreationForm: React.FC = () => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<CaseFormData>({
    resolver: zodResolver(caseSchema),
  });

  const onSubmit = async (data: CaseFormData) => {
    try {
      await createCase(data, data.thanaInchargeId);
      toast.success('Case created successfully');
      reset();
    } catch (error) {
      const errorMessage = handleApiError(error);
      toast.error(errorMessage);
    }
  };

  // ... form JSX
};
```

## Real-time Updates

### WebSocket Integration (Optional)

```typescript
// If you want real-time updates for case status changes
const useCaseWebSocket = (caseId: string) => {
  useEffect(() => {
    const ws = new WebSocket(`ws://localhost:3001/cases/${caseId}`);

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'CASE_UPDATED') {
        // Update case data in your state
        // This could trigger a refetch or update local state
      }
    };

    return () => ws.close();
  }, [caseId]);
};
```

## Testing

### API Mocking for Development

```typescript
// mockServiceWorker.js or similar
export const handlers = [
  rest.get(`${CASES_API}/my-pending`, (req, res, ctx) => {
    return res(
      ctx.json({
        message: 'Pending cases fetched successfully',
        data: mockCases,
      })
    );
  }),

  rest.post(`${CASES_API}`, (req, res, ctx) => {
    const newCase = {
      ...req.body,
      caseId: `RAHAT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      stage: 'created',
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return res(
      ctx.json({
        message: 'Case created successfully',
        data: newCase,
      })
    );
  }),
];
```

## Performance Optimization

### Pagination and Virtual Scrolling

```typescript
import { FixedSizeList as List } from 'react-window';

const VirtualizedCaseList: React.FC<{ cases: Case[] }> = ({ cases }) => {
  const Row = ({ index, style }: { index: number; style: React.CSSProperties }) => (
    <div style={style}>
      <CaseListItem case={cases[index]} />
    </div>
  );

  return (
    <List
      height={600}
      itemCount={cases.length}
      itemSize={80}
      width="100%"
    >
      {Row}
    </List>
  );
};
```

### Debounced Search

```typescript
import { useDebounce } from 'use-debounce';

const CaseSearch: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm] = useDebounce(searchTerm, 500);

  useEffect(() => {
    if (debouncedSearchTerm) {
      // Perform search API call
      searchCases(debouncedSearchTerm);
    }
  }, [debouncedSearchTerm]);

  return (
    <input
      type="text"
      placeholder="Search cases..."
      value={searchTerm}
      onChange={(e) => setSearchTerm(e.target.value)}
    />
  );
};
```

## Security Considerations

### Input Sanitization

```typescript
import DOMPurify from 'dompurify';

const sanitizeInput = (input: string): string => {
  return DOMPurify.sanitize(input);
};

// Usage in forms
const handleInputChange = (value: string) => {
  const sanitizedValue = sanitizeInput(value);
  setFormData((prev) => ({ ...prev, description: sanitizedValue }));
};
```

### Role-based UI Rendering

```typescript
const RoleBasedComponent: React.FC<{ userRole: string; allowedRoles: string[] }> = ({
  userRole,
  allowedRoles,
  children
}) => {
  if (!allowedRoles.includes(userRole)) {
    return null;
  }

  return <>{children}</>;
};

// Usage
<RoleBasedComponent userRole={userRole} allowedRoles={['tehsildar', 'collector']}>
  <AdminPanel />
</RoleBasedComponent>
```

## Example Usage

### Complete Case Workflow with Payment

```typescript
// 1. Create a case
const newCase = await createCase({
  victim: {
    name: 'John Doe',
    dob: new Date('1980-01-01'),
    dod: new Date('2024-12-01'),
    address: '123 Main St, City',
    description: 'Victim description',
    relative: {
      name: 'Jane Doe',
      contact: '1234567890',
      relation: 'spouse',
    },
  },
  thanaInchargeId: 'thana_incharge_user_id',
});

// 2. Forward case through workflow stages
await updateCaseWorkflow(newCase.caseId, { action: 'forward' });
await updateCaseWorkflow(newCase.caseId, { action: 'forward' });
// ... continue through stages

// 3. Close case with payment details
const closedCase = await closeCase(newCase.caseId, {
  amount: 150000,
  remark: "Payment processed for victim's family",
  paymentMethod: 'bank_transfer',
  beneficiaryDetails: {
    name: 'Jane Doe',
    accountNumber: '1234567890',
    bankName: 'State Bank of India',
    ifscCode: 'SBIN0001234',
  },
});

// 4. Generate final PDF
const finalPDF = await generateFinalCasePDF(closedCase.caseId);
```

### Testing with cURL

```bash
# Create a case
curl -X POST http://localhost:3001/api/v1/cases \
  -H "Content-Type: application/json" \
  -d '{
    "victim": {
      "name": "John Doe",
      "dob": "1980-01-01T00:00:00.000Z",
      "dod": "2024-12-01T00:00:00.000Z",
      "address": "123 Main St, City",
      "description": "Victim description",
      "relative": {
        "name": "Jane Doe",
        "contact": "1234567890",
        "relation": "spouse"
      }
    },
    "thanaInchargeId": "thana_incharge_user_id"
  }'

# Close case with payment details
curl -X POST http://localhost:3001/api/v1/cases/{caseId}/close \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 150000,
    "remark": "Payment processed for victim family",
    "paymentMethod": "bank_transfer",
    "beneficiaryDetails": {
      "name": "Jane Doe",
      "accountNumber": "1234567890",
      "bankName": "State Bank of India",
      "ifscCode": "SBIN0001234"
    }
  }'
```

## Deployment Checklist

- [ ] Environment variables configured
- [ ] API endpoints updated for production
- [ ] Error handling implemented
- [ ] Loading states added
- [ ] Form validation working
- [ ] PDF generation tested
- [ ] Role-based access working
- [ ] Responsive design implemented
- [ ] Error boundaries added
- [ ] Performance optimized
- [ ] Security measures implemented

## Support

For technical support or questions about the API integration, please refer to:

- API Documentation: `/cases/README.md`
- Case Management Service: `src/modules/cases/`
- PDF Generator: `src/lib/pdf-generator.ts`

---

**Note**: This guide assumes you're using React with TypeScript. Adapt the examples for your specific frontend framework and requirements.
