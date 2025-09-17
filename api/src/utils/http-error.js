// utils/http-error.js
import HTTP_STATUS from '#utils/http-status';

/** True if n is a valid HTTP error code (4xx/5xx) */
function isHttpStatus(n) {
  return Number.isFinite(n) && n >= 400 && n <= 599;
}

/**
 * Normalize any thrown error to a safe HTTP error shape.
 * - Prefers err.statusCode / err.status
 * - Falls back to err.code only if it's a valid HTTP status
 * - Otherwise defaults to 500
 * Also exposes PG info in `meta` (pgCode/detail) when present.
 */
export function toHttpError(err, fallback = HTTP_STATUS.INTERNAL_SERVER_ERROR) {
  let status = Number(err?.statusCode ?? err?.status);
  if (!isHttpStatus(status)) {
    const maybe = Number(err?.code);
    status = isHttpStatus(maybe) ? maybe : fallback;
  }

  const message =
    (typeof err?.message === 'string' && err.message) || 'Unexpected error';

  // If this looks like a Postgres error code (5 digits), surface it in meta,
  // but do NOT use it as HTTP status.
  const pgCode =
    typeof err?.code === 'string' && /^\d{5}$/.test(err.code) ? err.code : null;

  const meta = {};
  if (pgCode) meta.pgCode = pgCode;
  if (err?.detail) meta.detail = err.detail;
  if (err?.hint) meta.hint = err.hint;

  return { status, message, meta: Object.keys(meta).length ? meta : undefined };
}

/** Send a normalized HTTP error response via Fastify/Express reply */
export function sendHttpError(res, err) {
  const { status, message, meta } = toHttpError(err);
  const payload = { success: false, code: status, message };
  if (meta) payload.meta = meta;
  return res.status(status).send(payload);
}

export function httpFromError(err) {
  const n = Number(err?.code);
  return Number.isInteger(n) && n >= 100 && n <= 599 ? n : 500;
}
