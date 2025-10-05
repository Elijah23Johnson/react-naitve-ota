import { OTAError as OTAErrorType } from './types';

export class OTAError extends Error {
  public code: string;
  public details?: any;

  constructor(code: string, message: string, details?: any) {
    super(message);
    this.name = 'OTAError';
    this.code = code;
    this.details = details;
  }

  static fromError(error: any): OTAError {
    if (error instanceof OTAError) {
      return error;
    }

    if (error.code) {
      return new OTAError(error.code, error.message, error);
    }

    return new OTAError('UNKNOWN_ERROR', error.message || 'Unknown error occurred', error);
  }

  static networkError(message: string, details?: any): OTAError {
    return new OTAError('NETWORK_ERROR', message, details);
  }

  static downloadError(message: string, details?: any): OTAError {
    return new OTAError('DOWNLOAD_ERROR', message, details);
  }

  static installError(message: string, details?: any): OTAError {
    return new OTAError('INSTALL_ERROR', message, details);
  }

  static configError(message: string, details?: any): OTAError {
    return new OTAError('CONFIG_ERROR', message, details);
  }

  static versionError(message: string, details?: any): OTAError {
    return new OTAError('VERSION_ERROR', message, details);
  }
}
