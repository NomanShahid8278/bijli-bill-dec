import { toast } from 'sonner';
import { ApiError } from './api-client';

/** Shows an API (or unexpected) error as a toast with its hint or error code. */
export function showErrorToast(error: unknown) {
  if (error instanceof ApiError) {
    toast.error(error.message, { description: error.hint ?? (error.code !== 'INTERNAL' ? error.code : undefined) });
  } else {
    toast.error('Something went wrong', { description: String(error) });
  }
}
