import model from '#models/permission-requests.model';
import HTTP_STATUS from '#utils/http-status';
import knex from '#utils/knex';
// import promiseHandler from '#utils/promise-handler';
// import { hashAsync, isVerifyAsync } from '#utils/bcrypt';

const MODE_RANK = {
  View: 1,
  'View/Create': 2,
  'View/Create/Update': 3,
};

const ACTION = {
  APPROVED: 'APPROVED',
  DECLINED: 'DECLINED',
};

const defaultStatus = 'PENDING';

// Map actions set -> mode
// function modeFromActions(actions) {
//   if (actions.has('update')) return 'View/Create/Update';
//   if (actions.has('create')) return 'View/Create';
//   if (actions.has('display') || actions.has('visible')) return 'View';
//   // Fallback: if profile is odd (no expected actions), treat as minimal
//   return 'View';
// }

// Extract module_key from name like "learning_and_development_creator"
function moduleKeyFromProfileName(name) {
  // remove trailing suffixes if present
  const suffixes = ['_display', '_creator', '_all'];
  for (const s of suffixes) {
    if (name.endsWith(s)) return name.slice(0, -s.length);
  }
  return name;
}

function prettyModuleLabel(key) {
  // learning_and_development -> learning & development
  // marketing_content -> marketing content
  // chat_bot -> chat bot
  return key.replace(/_/g, ' ').replace(' and ', ' & ');
}

// function mapSuffixToMode(name) {
//   if (name.endsWith('_all')) return 'View/Create/Update';
//   if (name.endsWith('_creator')) return 'View/Create';
//   return 'View';
// }

function modeFromProfileName(name) {
  if (name.endsWith('_all')) return 'View/Create/Update';
  if (name.endsWith('_creator')) return 'View/Create';
  return 'View'; // _display or anything else defaults to View
}

const list = async () => {
  return await knex.transaction(async (trx) => {
    const rows = await model.fetchProfilesForLov(trx);

    // group by module key
    const grouped = rows.reduce((acc, r) => {
      const key = moduleKeyFromProfileName(r.name);
      if (!acc[key]) acc[key] = [];
      acc[key].push({
        id: r.id,
        name: modeFromProfileName(r.name),
      });
      return acc;
    }, {});

    // stable order: View, View/Create, View/Create/Update
    const sortOrder = { View: 1, 'View/Create': 2, 'View/Create/Update': 3 };

    const result = Object.entries(grouped).map(([key, perms]) => ({
      module: prettyModuleLabel(key),
      permissions: perms.sort((a, b) => sortOrder[a.name] - sortOrder[b.name]),
    }));

    return {
      code: HTTP_STATUS.OK,
      message: 'Permissions LOV fetched.',
      data: result,
    };
  });
};

// const create = async (req) => {
//   const { userId, profileId } = req.body;

//   return await knex.transaction(async (trx) => {
//     // 1) Load profile_activities (must be active)
//     const profile = await model.findProfileWithActions(trx, profileId);
//     if (!profile) {
//       const err = new Error('Profile not found or inactive');
//       err.code = HTTP_STATUS.NOT_FOUND;
//       throw err;
//     }

//     // 2) Turn act_ids -> actions from activities table
//     //    (defensive if act_ids is null/empty)
//     const actIds = Array.isArray(profile.act_ids) ? profile.act_ids : [];
//     const rows =
//       actIds.length > 0
//         ? await trx('activities')
//             .select('action')
//             .whereIn('id', actIds)
//             .andWhere({ is_active: true })
//         : [];

//     const actionSet = new Set(rows.map((r) => r.action));
//     const requestedMode = modeFromActions(actionSet);

//     // 3) Derive module key from profile name
//     const moduleKey = moduleKeyFromProfileName(profile.name);

//     // 4) Check an existing PENDING request for this (user, module)
//     const existing = await model.findPendingRequestByUserAndModule(
//       trx,
//       userId,
//       moduleKey
//     );

//     if (existing) {
//       const oldRank = MODE_RANK[existing.requested_mode] ?? 0;
//       const newRank = MODE_RANK[requestedMode] ?? 0;

//       if (newRank > oldRank) {
//         const updated = await model.upgradePendingRequest(
//           trx,
//           existing.id,
//           requestedMode
//         );

//         return {
//           code: HTTP_STATUS.OK,
//           message: 'Permission request upgraded.',
//           data: {
//             id: updated.id,
//             userId,
//             moduleKey,
//             requestedMode: updated.requested_mode,
//             status: updated.status,
//             createdAt: updated.created_at,
//             updatedAt: updated.updated_at,
//             upgraded: true,
//           },
//         };
//       }

//       return {
//         code: HTTP_STATUS.OK,
//         message: 'Permission request already pending.',
//         data: {
//           id: existing.id,
//           userId,
//           moduleKey,
//           requestedMode: existing.requested_mode,
//           status: existing.status,
//           createdAt: existing.created_at,
//           updatedAt: existing.updated_at,
//           upgraded: false,
//         },
//       };
//     }

//     // 5) Create new PENDING request
//     const created = await model.createRequest(trx, {
//       userId,
//       moduleKey,
//       requestedMode,
//     });

//     return {
//       code: HTTP_STATUS.CREATED,
//       message: 'Permission request submitted.',
//       data: {
//         id: created.id,
//         userId,
//         moduleKey,
//         requestedMode: created.requested_mode,
//         status: created.status,
//         createdAt: created.created_at,
//         updatedAt: created.updated_at,
//       },
//     };
//   });
// };

const create = async (req) => {
  const { userId, profileId } = req.body;

  return await knex.transaction(async (trx) => {
    // 1) Load profile_activities row (must be active)
    const profile = await model.findProfileWithActions(trx, profileId);
    if (!profile || profile.is_active === false) {
      const err = new Error('Profile not found or inactive');
      err.code = HTTP_STATUS.NOT_FOUND;
      throw err;
    }

    // 2) Determine requested_mode from profile.name suffix (authoritative)
    const requestedMode = modeFromProfileName(profile.name);

    // 3) Derive module_key from profile.name (strip suffix)
    const moduleKey = moduleKeyFromProfileName(profile.name);

    // 4) Check existing PENDING request for this (user, module)
    const existing = await model.findPendingRequestByUserAndModule(
      trx,
      userId,
      moduleKey
    );

    if (existing) {
      const oldRank = MODE_RANK[existing.requested_mode] ?? 0;
      const newRank = MODE_RANK[requestedMode] ?? 0;

      if (newRank > oldRank) {
        // upgrade mode and also store the new profileId that corresponds to the higher mode
        const updated = await model.upgradePendingRequest(
          trx,
          existing.id,
          requestedMode,
          profileId
        );

        return {
          code: HTTP_STATUS.OK,
          message: 'Permission request upgraded.',
          data: {
            id: updated.id,
            userId,
            profileId,
            moduleKey,
            requestedMode: updated.requested_mode,
            status: updated.status,
            createdAt: updated.created_at,
            updatedAt: updated.updated_at,
            upgraded: true,
          },
        };
      }

      // already pending with same or higher mode
      return {
        code: HTTP_STATUS.OK,
        message: 'Permission request already pending.',
        data: {
          id: existing.id,
          userId,
          profileId,
          moduleKey,
          requestedMode: existing.requested_mode,
          status: existing.status,
          createdAt: existing.created_at,
          updatedAt: existing.updated_at,
          upgraded: false,
        },
      };
    }

    // 5) Create new PENDING request (include profileId)
    const created = await model.createRequest(trx, {
      userId,
      profileId,
      moduleKey,
      requestedMode,
    });

    return {
      code: HTTP_STATUS.CREATED,
      message: 'Permission request submitted.',
      data: {
        id: created.id,
        userId,
        profileId,
        moduleKey,
        requestedMode: created.requested_mode,
        status: created.status,
        createdAt: created.created_at,
        updatedAt: created.updated_at,
      },
    };
  });
};

const permissionResolve = async (req) => {
  console.log('req:', req.body);

  const { requestId, action, accessDays, adminComments } = req.body || {};

  if (!requestId || !action) {
    const err = new Error('requestId and action are required');
    err.code = HTTP_STATUS.BAD_REQUEST;
    throw err;
  }
  if (![ACTION.APPROVED, ACTION.DECLINED].includes(action)) {
    const err = new Error('action must be APPROVED or DECLINED');
    err.code = HTTP_STATUS.BAD_REQUEST;
    throw err;
  }

  if (action === ACTION.APPROVED) {
    const { request, permission, fullAccess } = await model.approve({
      requestId,
      accessDays,
      adminComments,
    });

    console.log('request:', request, permission, fullAccess);

    return {
      code: HTTP_STATUS.OK,
      message: fullAccess
        ? 'Request approved (full access granted).'
        : `Request approved (limited access for ${accessDays} day(s)).`,
      data: {
        request: {
          id: request.id,
          userId: request.user_id,
          profileId: request.profile_id,
          moduleKey: request.module_key,
          requestedMode: request.requested_mode,
          status: request.status,
          adminComments: request.admin_comments,
          resolvedAt: request.resolved_at,
          createdAt: request.created_at,
          updatedAt: request.updated_at,
        },
        permission: permission
          ? {
              id: permission.id,
              userId: permission.user_id,
              profileId: permission.profile_id,
              isActive: permission.is_active,
              accessTime: permission.access_time, // null => unlimited
              createdAt: permission.created_at,
              updatedAt: permission.updated_at,
            }
          : null,
      },
    };
  }

  // DECLINED
  const { request } = await model.decline({
    requestId,
    adminComments,
  });

  return {
    code: HTTP_STATUS.OK,
    message: 'Request declined.',
    data: {
      request: {
        id: request.id,
        userId: request.user_id,
        profileId: request.profile_id,
        moduleKey: request.module_key,
        requestedMode: request.requested_mode,
        status: request.status,
        adminComments: request.admin_comments,
        resolvedAt: request.resolved_at,
        createdAt: request.created_at,
        updatedAt: request.updated_at,
      },
    },
  };
};

const permissionRequestList = async (req) => {
  const {
    status = defaultStatus,
    q = '',
    limit = 10,
    offset = 0,
  } = req.query || {};

  // Fetch page of rows
  const { rows, total } = await model.permissionRequestList({
    status,
    q: q?.trim() || '',
    limit: Number(limit),
    offset: Number(offset),
  });

  // Map to API shape
  // console.log('rows:', rows);

  const list = rows.map((r) => ({
    id: r.id,
    userId: r.userId,
    userName: r.userFullname || r.userEmail || 'Unknown User',
    userEmail: r.userEmail,
    profileId: r.profileId,
    moduleKey: moduleKeyFromProfileName(
      typeof r.profileName === 'string' ? r.profileName : ''
    ),
    requestedMode: r.requested_mode, // already normalized in model
    status: r.status,
    createdAt: r.created_at,
  }));

  return {
    list,
    total: Number(total || 0),
  };
};

const permissionRevoke = async ({ permissionId, reason, adminId }) => {
  if (!permissionId) {
    const e = new Error('permissionId is required');
    e.code = HTTP_STATUS.BAD_REQUEST;
    throw e;
  }
  const { before, after } = await model.permissionRevoke({
    permissionId,
    reason,
    adminId,
  });
  console.log('before, after:', before, after);

  return {
    id: after.id,
    userId: after.user_id,
    profileId: after.profile_id,
    isActive: after.is_active,
    accessTime: after.access_time,
    updatedAt: after.updated_at,
  };
};

export default {
  list,
  create,
  permissionResolve,
  permissionRequestList,
  permissionRevoke,
};
