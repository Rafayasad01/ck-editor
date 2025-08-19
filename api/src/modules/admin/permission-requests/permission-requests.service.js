import model from '#models/office-user.model';
import HTTP_STATUS from '#utils/http-status';
import knex from '#utils/knex';
// import promiseHandler from '#utils/promise-handler';
// import { hashAsync, isVerifyAsync } from '#utils/bcrypt';

const MODE_RANK = {
  View: 1,
  'View/Create': 2,
  'View/Create/Update': 3,
};

// Map actions set -> mode
function modeFromActions(actions) {
  if (actions.has('update')) return 'View/Create/Update';
  if (actions.has('create')) return 'View/Create';
  if (actions.has('display') || actions.has('visible')) return 'View';
  // Fallback: if profile is odd (no expected actions), treat as minimal
  return 'View';
}

// Extract module_key from name like "learning_and_development_creator"
function moduleKeyFromProfileName(name) {
  // remove trailing suffixes if present
  const suffixes = ['_display', '_creator', '_all'];
  for (const s of suffixes) {
    if (name.endsWith(s)) return name.slice(0, -s.length);
  }
  return name;
}

const create = async (req) => {
  const { userId, profileId } = req.body;

  return await knex.transaction(async (trx) => {
    // 1) Validate profile + derive actions + module_key
    const profile = await model.findProfileWithActions(trx, profileId);
    if (!profile) {
      const err = new Error('Profile not found or inactive');
      err.code = HTTP_STATUS.NOT_FOUND;
      throw err;
    }

    const moduleKey = moduleKeyFromProfileName(profile.name);
    const requestedMode = modeFromActions(profile.actions);

    // 2) Check if there is an existing PENDING request
    const existing = await model.findPendingRequestByUserAndModule(
      trx,
      userId,
      moduleKey
    );

    if (existing) {
      const oldRank = MODE_RANK[existing.requested_mode] ?? 0;
      const newRank = MODE_RANK[requestedMode] ?? 0;

      if (newRank > oldRank) {
        const updated = await model.upgradePendingRequest(
          trx,
          existing.id,
          requestedMode
        );

        return {
          code: HTTP_STATUS.OK,
          message: 'Permission request upgraded.',
          data: {
            id: updated.id,
            userId,
            moduleKey,
            requestedMode: updated.requested_mode,
            status: updated.status,
            createdAt: updated.created_at,
            updatedAt: updated.updated_at,
            upgraded: true,
          },
        };
      }

      // No upgrade, just return
      return {
        code: HTTP_STATUS.OK,
        message: 'Permission request already pending.',
        data: {
          id: existing.id,
          userId,
          moduleKey,
          requestedMode: existing.requested_mode,
          status: existing.status,
          createdAt: existing.created_at,
          updatedAt: existing.updated_at,
          upgraded: false,
        },
      };
    }

    // 3) Create new PENDING request
    const created = await model.createRequest(trx, {
      userId,
      moduleKey,
      requestedMode,
    });

    return {
      code: HTTP_STATUS.CREATED,
      message: 'Permission request submitted.',
      data: {
        id: created.id,
        userId,
        moduleKey,
        requestedMode: created.requested_mode,
        status: created.status,
        createdAt: created.created_at,
        updatedAt: created.updated_at,
      },
    };
  });
};

export default {
  create,
};
