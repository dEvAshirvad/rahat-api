# Case Management API Documentation

## Overview

The Case Management API enables efficient processing of financial assistance cases through different workflows based on case type. This system allows tehsildars to create cases with victim details, auto-assign users for different roles, and manage the entire case lifecycle through hierarchical reviews with approve/reject/terminate options.

## Case Types

The system supports two types of cases with different workflows:

### 1. Unnatural Death Cases

- **Workflow**: 9-stage process
- **Stages**: Created → Document Upload → SDM Review → Rahat Shakha Review → OIC Review → Additional Collector Review → Collector Approval → Additional Collector 2 → Closed
- **Description**: Full workflow for unnatural death cases requiring comprehensive review

### 2. Hit-and-Run Cases

- **Workflow**: 6-stage process
- **Stages**: Created → Document Upload → SDM Review → Rahat Shakha Review → Additional Collector Review → Collector Approval → Closed
- **Description**: Simplified workflow for hit-and-run cases, skipping OIC review and Additional Collector 2 stage

## Base URL

```
http://localhost:3001/api/v1/cases
```

## Authentication

All endpoints require authentication. Include the session token in cookies or use the appropriate authentication method.

## Role-User Mapping

The system uses a `roleUserMap` field to track which users are assigned to each role for a case:

```json
{
  "roleUserMap": {
    "tehsildar": "user_id_1",
    "thana-incharge": "user_id_2",
    "sdm": "user_id_3",
    "rahat-shakha": "user_id_4",
    "oic": "user_id_5",
    "additional-collector": "user_id_6",
    "collector": "user_id_7"
  }
}
```

## Workflow Stages

### Unnatural Death Cases (9-stage workflow)

#### 1. Created

- **Roles**: `['tehsildar']`
- **Actions**: `['forward']`
- **Description**: Case created with victim details
- **Next Stage**: `doc_upload`

#### 2. Document Upload

- **Roles**: `['tehsildar', 'thana-incharge']`
- **Actions**: `['forward']`
- **Description**: Upload required documents (Patwari Inspection, Postmortem Report, Inspection Report)
- **Required Documents**: 3
- **Next Stage**: `sdm_review`

#### 3. SDM Review

- **Roles**: `['sdm']`
- **Actions**: `['approve', 'reject']`
- **Description**: SDM reviews case and documents
- **Next Stage**: `rahat_shakha_review`
- **Reject Stage**: `doc_upload`

#### 4. Rahat Shakha Review

- **Roles**: `['rahat-shakha']`
- **Actions**: `['approve', 'reject']`
- **Description**: Rahat Shakha reviews case
- **Next Stage**: `oic_review`
- **Reject Stage**: `sdm_review`

#### 5. OIC Review

- **Roles**: `['oic']`
- **Actions**: `['approve', 'reject']`
- **Description**: OIC reviews case
- **Next Stage**: `additional_collector_review`
- **Reject Stage**: `rahat_shakha_review`

#### 6. Additional Collector Review

- **Roles**: `['additional-collector']`
- **Actions**: `['approve', 'reject']`
- **Description**: Additional Collector reviews case
- **Next Stage**: `collector_approval`
- **Reject Stage**: `oic_review`

#### 7. Collector Approval

- **Roles**: `['collector']`
- **Actions**: `['approve', 'reject', 'terminate']`
- **Description**: Collector makes final decision
- **Next Stage**: `additional_collector_2`
- **Reject Stage**: `additional_collector_review`
- **Terminate Stage**: `terminated`

#### 8. Notice Release

- **Roles**: `['additional-collector']`
- **Actions**: `['release_notice']`
- **Description**: Release notice to proceed
- **Next Stage**: `closed`

#### 9. Closed

- **Roles**: `['tehsildar']`
- **Actions**: `[]`
- **Description**: Case closed and payment processed
- **Final**: true

### Hit-and-Run Cases (6-stage workflow)

#### 1. Created

- **Roles**: `['tehsildar']`
- **Actions**: `['forward']`
- **Description**: Case created with victim details
- **Next Stage**: `doc_upload`

#### 2. Document Upload

- **Roles**: `['tehsildar', 'thana-incharge']`
- **Actions**: `['forward']`
- **Description**: Upload required documents (Patwari Inspection, Postmortem Report, Inspection Report)
- **Required Documents**: 3
- **Next Stage**: `sdm_review`

#### 3. SDM Review

- **Roles**: `['sdm']`
- **Actions**: `['approve', 'reject']`
- **Description**: SDM reviews case and documents
- **Next Stage**: `rahat_shakha_review`
- **Reject Stage**: `doc_upload`

#### 4. Rahat Shakha Review

- **Roles**: `['rahat-shakha']`
- **Actions**: `['approve', 'reject']`
- **Description**: Rahat Shakha reviews case
- **Next Stage**: `additional_collector_review`
- **Reject Stage**: `sdm_review`

#### 5. Additional Collector Review

- **Roles**: `['additional-collector']`
- **Actions**: `['approve', 'reject']`
- **Description**: Additional Collector reviews case
- **Next Stage**: `collector_approval`
- **Reject Stage**: `rahat_shakha_review`

#### 6. Collector Approval

- **Roles**: `['collector']`
- **Actions**: `['approve', 'reject', 'terminate']`
- **Description**: Collector makes final decision
- **Next Stage**: `closed` (automatically closed on approve)
- **Reject Stage**: `additional_collector_review`
- **Terminate Stage**: `terminated`

#### 7. Closed

- **Roles**: `['tehsildar']`
- **Actions**: `[]`
- **Description**: Case closed and payment processed
- **Final**: true

## Action Restrictions

The system enforces strict role and stage-based action restrictions:

| Stage                         | Role                          | Allowed Actions                      | Description                          |
| ----------------------------- | ----------------------------- | ------------------------------------ | ------------------------------------ |
| `created`                     | `tehsildar`                   | `['forward']`                        | Can forward to document upload       |
| `doc_upload`                  | `tehsildar`, `thana-incharge` | `['forward']`                        | Can forward after documents uploaded |
| `sdm_review`                  | `sdm`                         | `['approve', 'reject']`              | Can approve or reject case           |
| `rahat_shakha_review`         | `rahat-shakha`                | `['approve', 'reject']`              | Can approve or reject case           |
| `oic_review`                  | `oic`                         | `['approve', 'reject']`              | Can approve or reject case           |
| `additional_collector_review` | `additional-collector`        | `['approve', 'reject']`              | Can approve or reject case           |
| `collector_approval`          | `collector`                   | `['approve', 'reject', 'terminate']` | Can approve, reject, or terminate    |
| `additional_collector_2`      | `additional-collector`        | `['release_notice']`                 | Can release notice to close          |
| `closed`                      | Any role                      | `[]`                                 | No actions allowed on closed cases   |

## API Endpoints

### 1. Create Case

**POST** `/cases`

Creates a new case with victim details and initializes the workflow.

**Permissions**: Only tehsildars can create cases

**Request Body**:

```json
{
  "caseType": "unnatural-death",
  "thanaInchargeId": "thana_incharge_user_id",
  "victim": {
    "name": "string",
    "dob": "2020-01-01T00:00:00.000Z",
    "dod": "2020-01-01T00:00:00.000Z",
    "address": "string",
    "description": "string",
    "relative": {
      "name": "string",
      "contact": "string",
      "relation": "string"
    }
  }
}
```

**Case Type Options**:

- `unnatural-death`: Full 9-stage workflow with OIC review and additional collector 2 stage
- `hit-and-run`: Simplified 6-stage workflow without OIC review and additional collector 2 stage

**Response**:

```json
{
  "message": "Case created successfully",
  "data": {
    "caseId": "RAHAT-2025-1234-5678",
    "roleUserMap": {
      "tehsildar": "user_id_1",
      "thana-incharge": "user_id_2",
      "sdm": "user_id_3",
      "rahat-shakha": "user_id_4",
      "oic": "user_id_5",
      "additional-collector": "user_id_6",
      "collector": "user_id_7"
    },
    "victim": { ... },
    "stage": "created",
    "status": "pending",
    "currentRoles": ["tehsildar"],
    "documents": [],
    "remarks": [
      {
        "stage": 1,
        "remark": "Case created",
        "userId": "user_id",
        "date": "2025-01-01T00:00:00.000Z"
      }
    ]
  }
}
```

### 2. Get All Cases

**GET** `/cases`

Retrieves all cases with filtering and pagination.

**Permissions**: Only collectors can get all cases

**Query Parameters**:

- `stage` (optional): Filter by stage
- `status` (optional): Filter by status
- `createdBy` (optional): Filter by creator
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `sortBy` (optional): Sort field (default: createdAt)
- `sortOrder` (optional): Sort order (asc/desc, default: desc)

**Response**:

```json
{
  "message": "Cases fetched successfully",
  "data": {
    "docs": [...],
    "total": 100,
    "page": 1,
    "limit": 10,
    "totalPages": 10,
    "hasNextPage": true,
    "hasPreviousPage": false
  }
}
```

### 3. Get My Pending Cases

**GET** `/cases/my-pending`

Retrieves pending cases where the current user's role is in currentRoles and user is assigned to that role.

**Response**:

```json
{
  "message": "Pending cases fetched successfully",
  "data": [
    {
      "caseId": "RAHAT-2025-1234-5678",
      "roleUserMap": { ... },
      "victim": { ... },
      "stage": "doc_upload",
      "status": "pending",
      "currentRoles": ["tehsildar", "thana-incharge"]
    }
  ]
}
```

### 4. Get Case by ID

**GET** `/cases/:caseId`

Retrieves a specific case by ID.

**Response**:

```json
{
  "message": "Case fetched successfully",
  "data": {
    "caseId": "RAHAT-2025-1234-5678",
    "roleUserMap": { ... },
    "victim": { ... },
    "stage": "doc_upload",
    "status": "pending",
    "currentRoles": ["tehsildar", "thana-incharge"],
    "documents": [
      {
        "fileId": "file_id_1",
        "type": "patwari-inspection"
      },
      {
        "fileId": "file_id_2",
        "type": "postmortem-report"
      }
    ],
    "remarks": [...]
  }
}
```

### 5. Get Cases Ready to Close

**GET** `/cases/ready-to-close`

Retrieves cases that are ready to be closed (in "closed" stage with "pending" status) for tehsildars.

**Permissions**: Only tehsildars can access this endpoint

**Query Parameters**:

- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `sortBy` (optional): Sort field (default: createdAt)
- `sortOrder` (optional): Sort order (asc/desc, default: desc)

**Response**:

```json
{
  "message": "Cases ready to close fetched successfully",
  "data": {
    "docs": [
      {
        "caseId": "RAHAT-2025-1234-5678",
        "roleUserMap": {
          "tehsildar": "user_id_1",
          "thana-incharge": {
            "_id": "user_id_2",
            "name": "John Doe",
            "email": "john@example.com"
          },
          "sdm": {
            "_id": "user_id_3",
            "name": "Jane Smith",
            "email": "jane@example.com"
          }
        },
        "victim": { ... },
        "stage": "closed",
        "status": "pending",
        "currentRoles": ["tehsildar"],
        "documents": [
          {
            "fileId": {
              "_id": "file_id_1",
              "filename": "patwari-report.pdf",
              "originalName": "Patwari Inspection Report.pdf",
              "mimetype": "application/pdf"
            },
            "type": "patwari-inspection"
          }
        ],
        "remarks": [...]
      }
    ],
    "totalDocs": 25,
    "page": 1,
    "limit": 10,
    "totalPages": 3,
    "nextPage": true,
    "prevPage": false
  }
}
```

**Error Response** (if user is not a tehsildar):

```json
{
  "message": "Permission Denied",
  "error": "Only tehsildars can view cases ready to be closed",
  "status": 403,
  "timestamp": "2025-01-01T00:00:00.000Z"
}
```

### 6. Get Case Workflow Status

**GET** `/cases/:caseId/workflow/status`

Retrieves the current workflow status and available actions for a case.

**Response**:

```json
{
  "message": "Case workflow status fetched successfully",
  "data": {
    "caseId": "RAHAT-2025-1234-5678",
    "stage": "sdm_review",
    "status": "pending",
    "currentRoles": ["sdm"],
    "availableActions": ["approve", "reject"],
    "nextStage": "rahat_shakha_review",
    "canProceed": true
  }
}
```

### 7. Update Case Workflow

**PUT** `/cases/:caseId/workflow`

Updates the case workflow by performing actions like forward, approve, reject, etc.

**Request Body**:

```json
{
  "action": "forward|approve|reject|terminate|release_notice",
  "remark": "string (optional)"
}
```

**Response**:

```json
{
  "message": "Case workflow updated successfully",
  "data": {
    "caseId": "RAHAT-2025-1234-5678",
    "stage": "sdm_review",
    "status": "pending",
    "currentRoles": ["sdm"],
    "remarks": [...]
  }
}
```

**Action Restrictions**: The system enforces strict role and stage-based action restrictions. Users can only perform actions that are valid for their role and the current case stage.

### 8. Upload Documents

**POST** `/cases/:caseId/documents`

Uploads documents to a case in the doc_upload stage.

**Permissions**: Only tehsildars and thana-incharges can upload documents

**Request Body**:

```json
{
  "documents": [
    {
      "fileId": "file_id_from_files_api",
      "documentType": "patwari-inspection|postmortem-report|inspection-report"
    }
  ]
}
```

**Document Structure**:
Each document in the case now contains:

- `fileId`: Reference to the uploaded file
- `type`: Document type (patwari-inspection, postmortem-report, inspection-report)

**Required Documents**:

- Patwari Inspection Report
- Postmortem Report
- Inspection Report

**Response**:

```json
{
  "message": "Documents uploaded successfully",
  "data": {
    "caseId": "RAHAT-2025-1234-5678",
    "documents": [
      {
        "fileId": "file_id_1",
        "type": "patwari-inspection"
      },
      {
        "fileId": "file_id_2",
        "type": "postmortem-report"
      },
      {
        "fileId": "file_id_3",
        "type": "inspection-report"
      }
    ],
    "remarks": [...]
  }
}
```

### 9. Close Case

**POST** `/cases/:caseId/close`

Closes a case and creates a payment with specified details.

**Permissions**: Only tehsildars can close cases

**Request Body**:

```json
{
  "amount": 150000,
  "remark": "Payment processed for victim's family",
  "paymentMethod": "bank_transfer",
  "beneficiaryDetails": {
    "name": "Jane Doe",
    "accountNumber": "1234567890",
    "bankName": "State Bank of India",
    "ifscCode": "SBIN0001234"
  }
}
```

**Required Fields**:

- `amount`: Payment amount in rupees (minimum ₹1.5 lakh)
- `beneficiaryDetails.name`: Name of the beneficiary

**Optional Fields**:

- `remark`: Additional payment remarks
- `paymentMethod`: Payment method (bank_transfer, cash, cheque, online)
- `beneficiaryDetails.accountNumber`: Bank account number
- `beneficiaryDetails.bankName`: Bank name
- `beneficiaryDetails.ifscCode`: IFSC code

**Validation Rules**:

- Payment amount must be at least ₹1.5 lakh (150,000)
- Beneficiary name is required for all payment methods
- For bank transfers: account number, bank name, and IFSC code are required
- For other payment methods: only beneficiary name is required

**Response**:

```json
{
  "message": "Case closed and payment processed successfully",
  "data": {
    "caseId": "RAHAT-2025-1234-5678",
    "stage": "closed",
    "status": "closed",
    "paymentId": "payment_id",
    "remarks": [...]
  }
}
```

**Error Response** (if payment amount is insufficient):

```json
{
  "message": "Invalid Payment Amount",
  "error": "Payment amount must be at least ₹1.5 lakh (150,000)",
  "status": 400,
  "timestamp": "2025-01-01T00:00:00.000Z"
}
```

**Error Response** (if beneficiary details missing):

```json
{
  "message": "Missing Beneficiary Details",
  "error": "Beneficiary name is required",
  "status": 400,
  "timestamp": "2025-01-01T00:00:00.000Z"
}
```

**Error Response** (if bank details missing for transfer):

```json
{
  "message": "Missing Bank Details",
  "error": "Account number, bank name, and IFSC code are required for bank transfers",
  "status": 400,
  "timestamp": "2025-01-01T00:00:00.000Z"
}
```

### 10. Get Case Statistics

**GET** `/cases/stats/overview`

Retrieves case statistics.

**Response**:

```json
{
  "message": "Case statistics fetched successfully",
  "data": {
    "total": 100,
    "pending": 20,
    "approved": 30,
    "rejected": 10,
    "closed": 40,
    "byStage": [...]
  }
}
```

### 11. Get Workflow Stages Info

**GET** `/cases/workflow/stages`

Retrieves information about all workflow stages.

**Response**:

```json
{
  "message": "Workflow stages fetched successfully",
  "data": [
    {
      "stage": 1,
      "name": "Created",
      "description": "Case created with victim details",
      "roles": ["tehsildar"],
      "actions": ["forward"],
      "nextStage": "doc_upload"
    }
  ]
}
```

### 12. Get Document Types Info

**GET** `/cases/documents/types`

Retrieves information about document types.

**Response**:

```json
{
  "message": "Document types fetched successfully",
  "data": [
    {
      "type": "patwari-inspection",
      "name": "Patwari Inspection Report",
      "description": "Official inspection report from Patwari",
      "required": true,
      "uploadedBy": "tehsildar"
    },
    {
      "type": "postmortem-report",
      "name": "Postmortem Report",
      "description": "Medical postmortem examination report",
      "required": true,
      "uploadedBy": "thana-incharge"
    },
    {
      "type": "inspection-report",
      "name": "Inspection Report",
      "description": "Official inspection report from authorities",
      "required": true,
      "uploadedBy": "thana-incharge"
    }
  ]
}
```

### 13. Generate Case PDF

**GET** `/cases/:caseId/pdf`

Generates and downloads a PDF document for the specified case.

**Permissions**: User must have access to the case based on their role assignment

**Response**: PDF file download

**Features**:

- Government-style formatting with official headers
- Case information and victim details
- Current status and stage information
- Professional layout suitable for official use

**Usage**:

```bash
curl -X GET /cases/{caseId}/pdf \
  -H "Accept: application/pdf" \
  --output case-document.pdf
```

### 14. Generate Final Case PDF

**GET** `/cases/:caseId/final-pdf`

Generates and downloads a final PDF document for closed cases.

**Permissions**: User must have access to the case based on their role assignment

**Requirements**: Case must be in 'closed' stage

**Response**: PDF file download

**Features**:

- Complete case summary with closure information
- Payment details and processing information
- Official closure certificate
- Government stamp and final approval

**Usage**:

```bash
curl -X GET http://localhost:3001/api/v1/cases/{caseId}/final-pdf \
  -H "Accept: application/pdf" \
  --output final-case-document.pdf
```

**Error Response** (if case not closed):

```json
{
  "message": "Case Not Closed",
  "error": "Final PDF can only be generated for closed cases",
  "status": 400,
  "timestamp": "2025-01-01T00:00:00.000Z"
}
```

**Error Response** (if payment not found):

```json
{
  "message": "Payment Not Found",
  "error": "Final PDF requires payment information. Please ensure the case has been properly closed with payment.",
  "status": 400,
  "timestamp": "2025-01-01T00:00:00.000Z"
}
```

## Document Upload Process

1. **Upload File**: First upload the file using the files API

   ```bash
   curl -X POST http://localhost:3001/api/v1/files/upload \
     -F "file=@document.pdf" \
     -F "uploadedFor=patwari-inspection" \
     -F "entityType=patwari-inspection" \
     -F "description=Patwari Inspection Report" \
     -F "tags=rahat,patwari" \
     -F "isPublic=true"
   ```

2. **Link to Case**: Use the returned file ID to link the document to the case
   ```bash
   curl -X POST http://localhost:3001/api/v1/cases/{caseId}/documents \
     -H "Content-Type: application/json" \
     -d '{
       "documents": [
         {
           "fileId": "returned_file_id",
           "documentType": "patwari-inspection"
         }
       ]
     }'
   ```

## Error Responses

All endpoints return consistent error responses:

```json
{
  "message": "Error message",
  "error": "Detailed error information",
  "status": 400,
  "timestamp": "2025-01-01T00:00:00.000Z"
}
```

Common error codes:

- `400`: Bad Request (invalid data, missing required fields)
- `401`: Unauthorized (authentication required)
- `403`: Forbidden (insufficient permissions)
- `404`: Not Found (case not found)
- `500`: Internal Server Error

### Action Restriction Errors

When users try to perform actions not allowed for their role or stage:

```json
{
  "message": "Action Not Allowed",
  "error": "Action 'approve' is not allowed for role 'tehsildar' in stage 'created'. Allowed actions: forward",
  "status": 403,
  "timestamp": "2025-01-01T00:00:00.000Z"
}
```

### Stage Validation Errors

When actions are attempted on invalid stages:

```json
{
  "message": "Case Already Closed",
  "error": "Cannot perform actions on a closed case",
  "status": 400,
  "timestamp": "2025-01-01T00:00:00.000Z"
}
```

## Example Usage

### Complete Case Workflow

1. **Create Case** (Tehsildar)
2. **Forward to Document Upload** (Tehsildar)
3. **Upload Documents** (Tehsildar/Thana Incharge)
4. **Forward to SDM Review** (Tehsildar/Thana Incharge)
5. **Approve/Reject** (SDM)
6. **Continue through workflow stages**
7. **Close Case** (Tehsildar)

### Testing with cURL

```bash
# Create an unnatural death case
curl -X POST http://localhost:3001/api/v1/cases \
  -H "Content-Type: application/json" \
  -d '{
    "caseType": "unnatural-death",
    "thanaInchargeId": "thana_incharge_user_id",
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
    }
  }'

# Create a hit-and-run case
curl -X POST http://localhost:3001/api/v1/cases \
  -H "Content-Type: application/json" \
  -d '{
    "caseType": "hit-and-run",
    "thanaInchargeId": "thana_incharge_user_id",
    "victim": {
      "name": "John Doe",
      "dob": "1980-01-01T00:00:00.000Z",
      "dod": "2024-12-01T00:00:00.000Z",
      "address": "123 Main St, City",
      "description": "Hit and run victim",
      "relative": {
        "name": "Jane Doe",
        "contact": "1234567890",
        "relation": "spouse"
      }
    }
  }'

# Get pending cases
curl -X GET http://localhost:3001/api/v1/cases/my-pending

# Get cases ready to close (tehsildars only)
curl -X GET http://localhost:3001/api/v1/cases/ready-to-close?page=1&limit=10

# Update workflow
curl -X PUT http://localhost:3001/api/v1/cases/{caseId}/workflow \
  -H "Content-Type: application/json" \
  -d '{
    "action": "forward"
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

# Generate case PDF
curl -X GET http://localhost:3001/api/v1/cases/{caseId}/pdf \
  -H "Accept: application/pdf" \
  --output case-document.pdf

# Generate final case PDF (after case is closed)
curl -X GET http://localhost:3001/api/v1/cases/{caseId}/final-pdf \
  -H "Accept: application/pdf" \
  --output final-case-document.pdf
```

## Notes

- All dates are in ISO 8601 format
- File uploads must be done through the files API first
- Case IDs are auto-generated in format: `RAHAT-{YEAR}-{RANDOM}-{RANDOM}`
- Payment amount must be at least ₹1.5 lakh (150,000) when closing cases
- Auto-assignment of users is based on rahatRole in the user collection
- All workflow transitions are validated and enforced
- Remarks are automatically generated for each action
- Users can only access cases where they are assigned in the roleUserMap
- Payment validation includes method-specific requirements (bank details for transfers)
