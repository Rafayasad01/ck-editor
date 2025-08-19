// models/requestedPermissions.model.js

// ---- Profile helpers ----
async function findProfileWithActions(trx, profileId) {
  // Get profile with its actions (join profile_activities -> actions)
  const profile = await trx('profile_activities as pa')
    .select('pa.id', 'pa.profile_id', 'p.name as profile_name')
    .leftJoin('profiles as p', 'p.id', 'pa.profile_id')
    .where('pa.profile_id', profileId)
    .first();

  if (!profile) return null;

  // fetch related actions
  const actions = await trx('profile_activities')
    .where('profile_id', profileId)
    .pluck('act_id');

  return {
    id: profile.id,
    profile_id: profile.profile_id,
    name: profile.profile_name,
    actions,
  };
}

// ---- Requested Permissions ----
async function findPendingRequestByUserAndModule(trx, userId, moduleKey) {
  return await trx('requested_permissions')
    .where({ user_id: userId, module_key: moduleKey, status: 'PENDING' })
    .first();
}

async function upgradePendingRequest(trx, requestId, newMode) {
  const rows = await trx('requested_permissions')
    .where({ id: requestId })
    .update(
      {
        requested_mode: newMode,
        updated_at: trx.fn.now(),
      },
      [
        'id',
        'user_id',
        'module_key',
        'requested_mode',
        'status',
        'created_at',
        'updated_at',
      ]
    );

  return rows[0];
}

async function createRequest(trx, { userId, moduleKey, requestedMode }) {
  const rows = await trx('requested_permissions')
    .insert({
      user_id: userId,
      module_key: moduleKey,
      requested_mode: requestedMode,
      status: 'PENDING',
    })
    .returning([
      'id',
      'user_id',
      'module_key',
      'requested_mode',
      'status',
      'created_at',
      'updated_at',
    ]);

  return rows[0];
}

export default {
  findProfileWithActions,
  findPendingRequestByUserAndModule,
  upgradePendingRequest,
  createRequest,
};
