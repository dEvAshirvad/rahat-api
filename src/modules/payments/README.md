# Payments API Documentation

## Overview

The Payments API provides comprehensive payment management capabilities for the Rahat system. It enables users to create, track, update, and manage payments with role-based access control, advanced filtering, and comprehensive reporting features.

## Base URL

```
http://localhost:3001/api/v1/payments
```

## Authentication

All endpoints require authentication. Include the session token in cookies or use the appropriate authentication method.

## Payment Statuses

- **completed**: Payment has been successfully processed
- **pending**: Payment is waiting to be processed
- **failed**: Payment processing failed

## Role-Based Permissions

### Admin

- Full access to all payment operations
- Can delete payments
- Can perform bulk operations

### Collector

- Can view all payments
- Can create, update, and manage payments
- Can perform bulk operations
- Cannot delete payments

### Tehsildar

- Can create payments
- Can view their own payments
- Limited update capabilities

### Other Users

- Can only view their own payments
- No modification capabilities

## API Endpoints

### 1. Create Payment

**POST** `/payments`

Creates a new payment record.

**Permissions**: Tehsildars, Collectors, and Admins

**Request Body**:

```json
{
  "status": "completed|pending|failed",
  "amount": 150000,
  "remark": "Payment for case RAHAT-2025-1234-5678"
}
```

**Response**:

```json
{
  "message": "Payment created successfully",
  "data": {
    "_id": "payment_id",
    "status": "completed",
    "amount": 150000,
    "remark": "Payment for case RAHAT-2025-1234-5678",
    "processedBy": "user_id",
    "createdAt": "2025-01-01T00:00:00.000Z",
    "updatedAt": "2025-01-01T00:00:00.000Z"
  }
}
```

### 2. Get All Payments

**GET** `/payments`

Retrieves all payments with advanced filtering and pagination.

**Permissions**: Collectors and Admins only

**Query Parameters**:

- `status` (optional): Filter by payment status
- `processedBy` (optional): Filter by user who processed the payment
- `minAmount` (optional): Minimum amount filter
- `maxAmount` (optional): Maximum amount filter
- `startDate` (optional): Start date filter (ISO format)
- `endDate` (optional): End date filter (ISO format)
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `sortBy` (optional): Sort field (default: createdAt)
- `sortOrder` (optional): Sort order (asc/desc, default: desc)

**Response**:

```json
{
  "message": "Payments fetched successfully",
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

### 3. Get User's Payments

**GET** `/payments/my-payments`

Retrieves payments processed by the current user.

**Response**:

```json
{
  "message": "User payments fetched successfully",
  "data": {
    "docs": [...],
    "total": 25,
    "page": 1,
    "limit": 10,
    "totalPages": 3,
    "hasNextPage": true,
    "hasPreviousPage": false
  }
}
```

### 4. Get Payment by ID

**GET** `/payments/:paymentId`

Retrieves a specific payment by ID.

**Response**:

```json
{
  "message": "Payment fetched successfully",
  "data": {
    "_id": "payment_id",
    "status": "completed",
    "amount": 150000,
    "remark": "Payment for case RAHAT-2025-1234-5678",
    "processedBy": {
      "_id": "user_id",
      "name": "John Doe",
      "email": "john@example.com",
      "rahatRole": "tehsildar"
    },
    "createdAt": "2025-01-01T00:00:00.000Z",
    "updatedAt": "2025-01-01T00:00:00.000Z"
  }
}
```

### 5. Update Payment

**PUT** `/payments/:paymentId`

Updates an existing payment record.

**Permissions**: Admins and Collectors only

**Request Body**:

```json
{
  "status": "completed",
  "amount": 150000,
  "remark": "Updated payment remark"
}
```

**Response**:

```json
{
  "message": "Payment updated successfully",
  "data": {
    "_id": "payment_id",
    "status": "completed",
    "amount": 150000,
    "remark": "Updated payment remark",
    "processedBy": { ... },
    "createdAt": "2025-01-01T00:00:00.000Z",
    "updatedAt": "2025-01-01T00:00:00.000Z"
  }
}
```

### 6. Delete Payment

**DELETE** `/payments/:paymentId`

Deletes a payment record.

**Permissions**: Admins only

**Note**: Only pending payments can be deleted.

**Response**:

```json
{
  "message": "Payment deleted successfully"
}
```

### 7. Update Payment Status

**PATCH** `/payments/:paymentId/status`

Updates the status of a specific payment.

**Permissions**: Admins and Collectors only

**Request Body**:

```json
{
  "status": "completed",
  "remark": "Payment processed successfully"
}
```

**Response**:

```json
{
  "message": "Payment status updated successfully",
  "data": {
    "_id": "payment_id",
    "status": "completed",
    "amount": 150000,
    "remark": "Payment processed successfully",
    "processedBy": { ... },
    "createdAt": "2025-01-01T00:00:00.000Z",
    "updatedAt": "2025-01-01T00:00:00.000Z"
  }
}
```

### 8. Bulk Update Payment Statuses

**PATCH** `/payments/bulk/status`

Updates the status of multiple payments at once.

**Permissions**: Admins and Collectors only

**Request Body**:

```json
{
  "paymentIds": ["payment_id_1", "payment_id_2", "payment_id_3"],
  "status": "completed",
  "remark": "Bulk status update"
}
```

**Response**:

```json
{
  "message": "Bulk payment status update completed. 3 successful, 0 failed.",
  "data": {
    "success": 3,
    "failed": 0,
    "errors": []
  }
}
```

### 9. Search Payments

**GET** `/payments/search/:searchTerm`

Searches payments by remark or payment ID.

**Query Parameters**:

- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `sortBy` (optional): Sort field (default: createdAt)
- `sortOrder` (optional): Sort order (asc/desc, default: desc)

**Response**:

```json
{
  "message": "Payments search completed successfully",
  "data": {
    "docs": [...],
    "total": 5,
    "page": 1,
    "limit": 10,
    "totalPages": 1,
    "hasNextPage": false,
    "hasPreviousPage": false
  }
}
```

### 10. Get Payment Statistics

**GET** `/payments/stats/overview`

Retrieves comprehensive payment statistics.

**Response**:

```json
{
  "message": "Payment statistics fetched successfully",
  "data": {
    "total": 100,
    "totalAmount": 15000000,
    "completed": 80,
    "pending": 15,
    "failed": 5,
    "byStatus": [
      {
        "status": "completed",
        "count": 80,
        "amount": 12000000
      },
      {
        "status": "pending",
        "count": 15,
        "amount": 2250000
      },
      {
        "status": "failed",
        "count": 5,
        "amount": 750000
      }
    ],
    "byMonth": [
      {
        "month": "2025-01",
        "count": 25,
        "amount": 3750000
      },
      {
        "month": "2024-12",
        "count": 30,
        "amount": 4500000
      }
    ]
  }
}
```

### 11. Get Payment Status Options

**GET** `/payments/status/options`

Retrieves available payment status options with descriptions.

**Response**:

```json
{
  "message": "Payment status options fetched successfully",
  "data": [
    {
      "value": "completed",
      "label": "Completed",
      "description": "Payment has been successfully processed",
      "color": "green"
    },
    {
      "value": "pending",
      "label": "Pending",
      "description": "Payment is waiting to be processed",
      "color": "yellow"
    },
    {
      "value": "failed",
      "label": "Failed",
      "description": "Payment processing failed",
      "color": "red"
    }
  ]
}
```

### 12. Export Payments (CSV)

**GET** `/payments/export/csv`

Exports payments data in CSV format.

**Permissions**: Collectors and Admins only

**Query Parameters**:

- `status` (optional): Filter by payment status
- `processedBy` (optional): Filter by user who processed the payment
- `minAmount` (optional): Minimum amount filter
- `maxAmount` (optional): Maximum amount filter
- `startDate` (optional): Start date filter (ISO format)
- `endDate` (optional): End date filter (ISO format)

**Response**: CSV file download

## Advanced Filtering Examples

### Filter by Amount Range

```bash
GET /payments?minAmount=100000&maxAmount=200000
```

### Filter by Date Range

```bash
GET /payments?startDate=2025-01-01T00:00:00.000Z&endDate=2025-01-31T23:59:59.999Z
```

### Filter by Status and User

```bash
GET /payments?status=completed&processedBy=user_id
```

### Sort by Amount (Ascending)

```bash
GET /payments?sortBy=amount&sortOrder=asc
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
- `404`: Not Found (payment not found)
- `500`: Internal Server Error

## Example Usage

### Create a Payment

```bash
curl -X POST http://localhost:3001/api/v1/payments \
  -H "Content-Type: application/json" \
  -d '{
    "status": "completed",
    "amount": 150000,
    "remark": "Payment for case RAHAT-2025-1234-5678"
  }'
```

### Get Payments with Filtering

```bash
curl -X GET "http://localhost:3001/api/v1/payments?status=completed&minAmount=100000&page=1&limit=20"
```

### Update Payment Status

```bash
curl -X PATCH http://localhost:3001/api/v1/payments/{paymentId}/status \
  -H "Content-Type: application/json" \
  -d '{
    "status": "completed",
    "remark": "Payment processed successfully"
  }'
```

### Bulk Update Statuses

```bash
curl -X PATCH http://localhost:3001/api/v1/payments/bulk/status \
  -H "Content-Type: application/json" \
  -d '{
    "paymentIds": ["id1", "id2", "id3"],
    "status": "completed",
    "remark": "Bulk update completed"
  }'
```

### Search Payments

```bash
curl -X GET "http://localhost:3001/api/v1/payments/search/RAHAT-2025?page=1&limit=10"
```

### Export to CSV

```bash
curl -X GET "http://localhost:3001/api/v1/payments/export/csv?status=completed" \
  -o payments-export.csv
```

## Business Rules

1. **Payment Creation**: Only tehsildars, collectors, and admins can create payments
2. **Payment Viewing**:
   - Admins and collectors can view all payments
   - Other users can only view payments they processed
3. **Payment Updates**: Only admins and collectors can update payments
4. **Payment Deletion**: Only admins can delete payments, and only pending payments can be deleted
5. **Status Updates**: Completed payments cannot have their status changed to pending or failed
6. **Amount Validation**: Amount must be a positive number
7. **Bulk Operations**: Bulk operations are atomic - if any payment fails, the operation reports the failure

## Performance Considerations

- All list endpoints support pagination to handle large datasets
- Search functionality uses database indexes for optimal performance
- Export functionality limits results to prevent memory issues
- Statistics are calculated using MongoDB aggregation pipelines for efficiency

## Security Features

- Role-based access control for all operations
- User can only access their own payments unless they have admin/collector privileges
- Input validation using Zod schemas
- SQL injection protection through parameterized queries
- Audit trail with processedBy and timestamp fields
