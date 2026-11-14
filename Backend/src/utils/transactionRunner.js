const mongoose = require('mongoose');

/**
 * Universal Multi-Entity Transaction Runner.
 * Executes `workFn(session)` inside a replica set transaction with automatic commit/abort.
 * Automatically falls back to session-less execution when running on a standalone MongoDB instance.
 *
 * @param {Function} workFn - async function(session) returning a result
 * @returns {Promise<any>}
 */
async function runWithTransaction(workFn) {
  let session = null;
  try {
    session = await mongoose.startSession();
    session.startTransaction();

    const result = await workFn(session);

    await session.commitTransaction();
    session.endSession();
    return result;
  } catch (err) {
    if (session) {
      try {
        await session.abortTransaction();
      } catch (_) {}
      try {
        session.endSession();
      } catch (_) {}
    }

    const isNotReplicaSet =
      err.codeName === 'IllegalOperation' ||
      err.message?.includes('Transaction numbers') ||
      err.message?.includes('replica set') ||
      err.message?.includes('not supported') ||
      err.message?.includes('standalone');

    if (isNotReplicaSet) {
      // Graceful fallback for standalone local MongoDB instances (no replica set configured)
      return await workFn(null);
    }

    throw err;
  }
}

module.exports = { runWithTransaction };
