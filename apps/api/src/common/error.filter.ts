import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

export interface ErrorBody {
  error: { code: string; message: string; details?: unknown; requestId?: string };
}

/** Gives every error the same JSON shape and never leaks internals on a 5xx. */
@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(ErrorFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const res = http.getResponse<Response>();
    const requestId = http.getRequest<Request & { id?: string }>().id;

    const status = statusOf(exception);
    if (status >= 500) {
      this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    }
    if (res.headersSent) {
      res.end();
      return;
    }

    const body: ErrorBody = {
      error: { code: HttpStatus[status] ?? 'ERROR', message: 'Something went wrong', requestId },
    };
    if (status < 500 && exception instanceof Error) {
      body.error.message = exception.message;
      const payload = exception instanceof HttpException ? exception.getResponse() : undefined;
      if (typeof payload === 'object') {
        const { code, details } = payload as { code?: unknown; details?: unknown };
        if (typeof code === 'string') body.error.code = code;
        if (details !== undefined) body.error.details = details;
      }
    }
    res.status(status).json(body);
  }
}

/** Express body-parser errors (bad JSON, body too large) carry a 4xx `status` of their own. */
function statusOf(exception: unknown): number {
  if (exception instanceof HttpException) return exception.getStatus();
  const status = (exception as { status?: unknown } | null | undefined)?.status;
  return typeof status === 'number' && status >= 400 && status < 500 ? status : 500;
}
