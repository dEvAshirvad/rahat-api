import { errorLogger } from '@/configs/logger';
import { AuditModel } from '@/modules/audit/audit.model';
import { NextFunction, Request, Response } from 'express';

export default async function AuditMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  // Only audit if user is authenticated and method is POST, PUT, or DELETE
  if (req.user?.id && ['POST', 'PUT', 'DELETE'].includes(req.method)) {
    const originalJson = res.json;
    const originalSend = res.send;
    const originalEnd = res.end;

    let responseBody: any = null;
    let responseSent = false;

    // Override response methods to capture response data
    res.json = function (body: any) {
      if (!responseSent) {
        responseBody = body;
        responseSent = true;
      }
      return originalJson.call(this, body);
    };

    res.send = function (body: any) {
      if (!responseSent) {
        responseBody = body;
        responseSent = true;
      }
      return originalSend.call(this, body);
    };

    res.end = function (chunk?: any, encoding?: any) {
      if (!responseSent && chunk) {
        responseBody = chunk;
        responseSent = true;
      }
      return originalEnd.call(this, chunk, encoding);
    };

    // Capture response when request finishes
    res.on('finish', () => {
      try {
        // Only create audit record if we have valid data
        if (req.user?.id && responseBody !== null) {
          AuditModel.create({
            action: req.method as 'POST' | 'PUT' | 'DELETE',
            path: req.originalUrl,
            payload: req.body || {},
            response: responseBody || {},
            user: req.user.id,
            createdAt: new Date(),
          }).catch((err) => {
            errorLogger.error('Failed to create audit record:', err);
          });
        }
      } catch (error) {
        errorLogger.error('Error in audit middleware:', error);
      }
    });
  }

  next();
}
