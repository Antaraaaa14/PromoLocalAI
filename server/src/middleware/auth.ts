import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User, UserRole } from '../models/User.js';

export interface AuthUser {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  title: string;
  assignedBranchIds: string[];
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

export function signToken(user: AuthUser): string {
  return jwt.sign(
    {
      userId: user.userId,
      email: user.email,
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: '24h' }
  );
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }

    const token = authHeader.slice(7).trim();
    const payload = jwt.verify(token, env.jwtSecret) as { userId: string };
    const user = await User.findOne({ userId: payload.userId, isActive: true }).lean();

    if (!user) {
      res.status(401).json({ error: 'Invalid or expired session.' });
      return;
    }

    req.user = {
      userId: user.userId,
      name: user.name,
      email: user.email,
      role: user.role,
      title: user.title,
      assignedBranchIds: user.assignedBranchIds || [],
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        error: `Access denied. Role '${req.user.role}' is not authorized for this action. Required: ${allowedRoles.join(', ')}.`,
      });
      return;
    }
    next();
  };
}

export function canManagerApproveBranch(user: AuthUser, branchId: string): boolean {
  if (user.role !== 'branch_manager') return false;
  return user.assignedBranchIds.includes(branchId);
}
