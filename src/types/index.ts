/**
 * Core data models and types for the Lucky Number Assignment System
 */

export interface NumberAssignment {
  userId: string;
  number: number;
  assignedAt: Date;
  ipAddress: string;
  userAgent: string;
}

export interface SystemState {
  assignedNumbers: Set<number>;
  assignments: Map<string, NumberAssignment>;
  lastUpdated: Date;
}

// API Response Types
export interface AssignNumberResponse {
  success: boolean;
  number?: number;
  message: string;
  isComplete: boolean;
  error?: string;
}

export interface CheckNumberResponse {
  success: boolean;
  number?: number;
  hasAssignment: boolean;
  message: string;
  error?: string;
}

export interface StatusResponse {
  success: boolean;
  availableCount: number;
  totalAssigned: number;
  isComplete: boolean;
  message: string;
  error?: string;
}

// Error Types
export interface ApiError {
  message: string;
  code: string;
  statusCode: number;
}

export class LuckyNumberError extends Error {
  public readonly code: string;
  public readonly statusCode: number;

  constructor(message: string, code: string = 'UNKNOWN_ERROR', statusCode: number = 500) {
    super(message);
    this.name = 'LuckyNumberError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

// Application State Types
export interface AppState {
  isLoading: boolean;
  assignedNumber: number | null;
  hasAssignment: boolean;
  error: string | null;
  systemStatus: {
    availableCount: number;
    totalAssigned: number;
    isComplete: boolean;
  } | null;
}

// Constants
export const TOTAL_NUMBERS = 12;
export const AVAILABLE_NUMBERS = Array.from({ length: TOTAL_NUMBERS }, (_, i) => i + 1);

// Validation Types
export type ValidationResult = {
  isValid: boolean;
  errors: string[];
};

// Redis/Database Types (for server-side)
export interface RedisAssignment {
  userId: string;
  number: number;
  assignedAt: string; // ISO string for Redis storage
  ipAddress: string;
  userAgent: string;
}

export interface RedisSystemState {
  assignedNumbers: number[];
  totalAssigned: number;
  lastUpdated: string; // ISO string
}