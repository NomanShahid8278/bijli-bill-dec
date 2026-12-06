import type { BillResponse } from '@bill-decoder/contracts';
import type { BillRecordWithId } from './bill.schema';

type StoredBill = Partial<BillRecordWithId> & Pick<BillRecordWithId, '_id'> & { __v?: number };

const toIsoString = (value: Date | string | undefined) => (value ? new Date(value).toISOString() : '');

/** Maps a stored bill to the API response. The server-side image path and Mongo internals are never exposed. */
export function toBillResponse(record: StoredBill): BillResponse {
  const { _id, __v: _version, imagePath: _imagePath, qa, createdAt, updatedAt, ...fields } = record;
  const id = String(_id);
  return {
    ...fields,
    id,
    imageUrl: `/api/bills/${id}/image`,
    qa: qa?.map((entry) => ({ question: entry.question, answer: entry.answer, createdAt: toIsoString(entry.createdAt) })),
    createdAt: toIsoString(createdAt),
    updatedAt: toIsoString(updatedAt),
  } as BillResponse;
}
