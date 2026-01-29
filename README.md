# Rahat API - Case Management System

A comprehensive Node.js/Express API for managing financial assistance cases through a multi-stage workflow system. The system supports different case types with role-based access control, document management, payment processing, and audit logging.

## 🚀 Features

### Core Functionality

- **Dual Case Type System**: Support for both unnatural death and hit-and-run cases with different workflows
- **Multi-Stage Workflow**: 9-stage process for unnatural death, 6-stage for hit-and-run cases
- **Role-Based Access Control**: Hierarchical user roles with specific permissions
- **Document Management**: File upload and linking system with type validation
- **Payment Processing**: Integrated payment system with beneficiary details
- **Audit Logging**: Comprehensive audit trail for all actions
- **PDF Generation**: Government-style case reports and final certificates
- **Pagination & Filtering**: Advanced query capabilities across all endpoints

### Case Types & Workflows

#### Unnatural Death Cases (9-stage workflow)

1. **Created** → 2. **Document Upload** → 3. **SDM Review** → 4. **Rahat Shakha Review** → 5. **OIC Review** → 6. **Additional Collector Review** → 7. **Collector Approval** → 8. **Notice Release** → 9. **Closed**

#### Hit-and-Run Cases (6-stage workflow)

1. **Created** → 2. **Document Upload** → 3. **SDM Review** → 4. **Rahat Shakha Review** → 5. **Additional Collector Review** → 6. **Collector Approval** → 7. **Closed**

### User Roles

- **Tehsildar**: Case creation and document upload
- **Thana Incharge**: Document upload assistance
- **SDM**: Case review and approval
- **Rahat Shakha**: Case review and approval
- **OIC**: Case review (unnatural death only)
- **Additional Collector**: Case review and notice release
- **Collector**: Final approval and termination

## 🏗️ Architecture

### Technology Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: Better-Auth
- **File Storage**: Local file system with MongoDB metadata
- **PDF Generation**: PDFKit
- **Validation**: Zod schemas
- **Logging**: Winston

### Project Structure

```
src/
├── configs/           # Configuration files
│   ├── db/           # Database configurations
│   ├── env.ts        # Environment variables
│   ├── logger.ts     # Logging configuration
│   └── server.config.ts
├── lib/              # Core utilities
│   ├── auth.ts       # Authentication setup
│   ├── errors/       # Custom error classes
│   └── pdf-generator.ts
├── middlewares/      # Express middlewares
│   ├── auditMiddleware.ts
│   └── requireUser.ts
├── modules/          # Feature modules
│   ├── cases/        # Case management
│   ├── files/        # File management
│   ├── payments/     # Payment processing
│   └── audit/        # Audit logging
├── scripts/          # Utility scripts
│   └── seed.ts       # Database seeding
├── types/            # TypeScript type definitions
└── server.ts         # Application entry point
```

## 🛠️ Installation & Setup

### Prerequisites

- Node.js (v18 or higher)
- MongoDB (v5 or higher)
- npm or yarn

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd rahat-api

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Configure environment variables
# Update .env with your MongoDB URI and other settings
```

### Environment Variables

```env
# Database
MONGO_URI=mongodb://localhost:27017/rahatv2

# Server
PORT=3001
NODE_ENV=development

# Authentication
BETTER_AUTH_SECRET=your-secret-key
BETTER_AUTH_URL=http://localhost:3001

# File Upload
MAX_FILE_SIZE=10485760  # 10MB
UPLOAD_PATH=./uploads
```

### Database Setup

```bash
# Run database seeding
npm run seed

# This will create:
# - 4 SDMs with different jurisdictions
# - 34 Tehsildars from CSV data
# - Other administrative roles
# - Default password: admin1234
```

## 🚀 Getting Started

### Start the Server

```bash
# Development
npm run dev

# Production
npm run build
npm start
```

### API Base URL

```
http://localhost:3001/api/v1
```

## 📚 API Documentation

### Authentication

All endpoints require authentication. Include session tokens in cookies or use appropriate authentication methods.

### Core Modules

#### 1. Case Management (`/cases`)

- **POST** `/cases` - Create new case
- **GET** `/cases` - Get all cases (collectors only)
- **GET** `/cases/my-pending` - Get user's pending cases
- **GET** `/cases/:id` - Get case by ID
- **GET** `/cases/ready-to-close` - Get cases ready for closure
- **PUT** `/cases/:id/workflow` - Update case workflow
- **POST** `/cases/:id/documents` - Upload documents
- **POST** `/cases/:id/close` - Close case with payment
- **GET** `/cases/:id/pdf` - Generate case PDF
- **GET** `/cases/:id/final-pdf` - Generate final PDF

#### 2. File Management (`/files`)

- **POST** `/files/upload` - Upload files
- **GET** `/files` - Get files with filtering
- **GET** `/files/:id` - Get file by ID
- **DELETE** `/files/:id` - Delete file

#### 3. Payment Management (`/payments`)

- **POST** `/payments` - Create payment
- **GET** `/payments` - Get payments with filtering
- **GET** `/payments/:id` - Get payment by ID
- **PUT** `/payments/:id` - Update payment
- **DELETE** `/payments/:id` - Delete payment

### Example API Usage

#### Create a Case

```bash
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
```

#### Upload Documents

```bash
# First upload file
curl -X POST http://localhost:3001/api/v1/files/upload \
  -F "file=@document.pdf" \
  -F "uploadedFor=patwari-inspection" \
  -F "entityType=patwari-inspection" \
  -F "description=Patwari Inspection Report"

# Then link to case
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

#### Close Case with Payment

```bash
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

## 🔧 Development

### Available Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm start            # Start production server
npm run seed         # Seed database
npm run lint         # Run ESLint
npm test             # Run tests
```

### Database Seeding

The seed script creates a comprehensive set of users:

- **4 SDMs**: Raipur, Tilda, Abhanpur, Mandir Hasoud
- **34 Tehsildars**: From CSV data with jurisdiction mapping
- **Administrative Roles**: Collector, Additional Collector, Rahat Shakha, OIC

### Adding New Features

1. Create module in `src/modules/`
2. Define models with Zod validation
3. Implement service layer with business logic
4. Create routes with proper validation
5. Add to main router in `src/modules/index.ts`
6. Update documentation

## 🔒 Security Features

### Authentication & Authorization

- Session-based authentication with Better-Auth
- Role-based access control (RBAC)
- JWT token validation
- Password hashing with bcrypt

### Data Validation

- Zod schema validation for all inputs
- File type and size validation
- SQL injection prevention with Mongoose
- XSS protection with input sanitization

### Audit Logging

- Comprehensive audit trail for all actions
- User action tracking
- Request/response logging
- Error tracking and monitoring

## 📊 Monitoring & Logging

### Logging Levels

- **Error**: System errors and exceptions
- **Warn**: Warning messages and deprecated features
- **Info**: General information and user actions
- **Debug**: Detailed debugging information

### Audit Trail

All critical actions are logged:

- Case creation and updates
- Document uploads
- Payment processing
- User authentication
- Workflow transitions

## 🚀 Deployment

### Production Checklist

- [ ] Environment variables configured
- [ ] Database connection established
- [ ] File storage configured
- [ ] SSL certificates installed
- [ ] Monitoring setup
- [ ] Backup strategy implemented

### Docker Deployment

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3001
CMD ["npm", "start"]
```

### Environment-Specific Configurations

- **Development**: Local MongoDB, debug logging
- **Staging**: Cloud MongoDB, limited logging
- **Production**: High-availability MongoDB, minimal logging

## 🤝 Contributing

### Development Guidelines

1. Follow TypeScript best practices
2. Use meaningful commit messages
3. Write comprehensive tests
4. Update documentation
5. Follow the existing code structure

### Code Style

- Use ESLint configuration
- Follow naming conventions
- Add JSDoc comments for functions
- Use meaningful variable names

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

### Common Issues

1. **Database Connection**: Ensure MongoDB is running
2. **File Uploads**: Check upload directory permissions
3. **Authentication**: Verify session tokens
4. **CORS**: Configure allowed origins

### Getting Help

- Check the API documentation in each module
- Review error logs for debugging
- Contact the development team for support

## 🔄 Version History

### v1.0.0

- Initial release with case management
- Dual case type system
- Role-based access control
- Document management
- Payment processing
- Audit logging
- PDF generation

---

**Rahat API** - Streamlining case management for financial assistance programs.
