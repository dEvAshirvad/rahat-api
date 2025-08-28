import mongoose, { Schema } from 'mongoose';

const auditSchema = new mongoose.Schema({
  action: { type: String, required: true, enum: ['POST', 'PUT', 'DELETE'] },
  path: { type: String, required: true },
  payload: { type: Schema.Types.Mixed, required: false, default: {} },
  response: { type: Schema.Types.Mixed, required: false, default: {} },
  user: { type: Schema.Types.ObjectId, ref: 'user', required: true },
  createdAt: { type: Date, required: true },
});

const AuditModel = mongoose.model('tbl_audit', auditSchema);

export { AuditModel };
