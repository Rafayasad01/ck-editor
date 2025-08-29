/**
 * @param {import('knex').Knex} knex
 */
import { hashAsync } from '#utils/bcrypt';

export async function seed(knex) {
  const now = new Date();

  // --- Departments we expect to exist after seeding ---
  const departmentNames = ['Learning & Development', 'Marketing Content'];

  // --- Names we expect to exist after seeding ---
  const activityNames = [
    // parents
    'learning_and_development',
    'marketing_content',
    // L&D children
    'learning_and_development_visible',
    'learning_and_development_display',
    'learning_and_development_create',
    'learning_and_development_update',
    // MC children
    'marketing_content_visible',
    'marketing_content_display',
    'marketing_content_create',
    'marketing_content_update',
    // CB children
    'chat_bot_visible',
    'chat_bot_display',
    'chat_bot_create',
    'chat_bot_update',
  ];

  const profileNames = [
    'learning_and_development_display',
    'learning_and_development_creator',
    'learning_and_development_all',
    'marketing_content_display',
    'marketing_content_creator',
    'marketing_content_all',
    'chat_bot_display',
    'chat_bot_creator',
    'chat_bot_all',
  ];

  const allPresent = (expected, foundRows) => {
    const found = new Set(foundRows.map((r) => r.name));
    return expected.every((n) => found.has(n));
  };

  // Check if already seeded
  const existingDepts = await knex('departments')
    .select('name')
    .whereIn('name', departmentNames);

  const existingActs = await knex('activities')
    .select('name')
    .whereIn('name', activityNames);
  const existingProfiles = await knex('profile_activities')
    .select('name')
    .whereIn('name', profileNames);
  const existingSuperUser = await knex('office_users')
    .select('email')
    .where({ email: 'superuser@gmail.com' })
    .first();

  if (
    allPresent(departmentNames, existingDepts) &&
    allPresent(activityNames, existingActs) &&
    allPresent(profileNames, existingProfiles) &&
    existingSuperUser
  ) {
    console.log('Already seeded.');
    return;
  }

  // Use a transaction for consistency
  await knex.transaction(async (trx) => {
    // ---------- 0) Departments (UPSERT by name) ----------
    const departments = [
      {
        name: 'Learning & Development',
        desc: 'Department for internal training, SOPs, playbooks, and knowledge sharing.',
        is_active: true,
      },
      {
        name: 'Marketing Content',
        desc: 'Department for brand assets, campaign content, copy, and design guidelines.',
        is_active: true,
      },
    ];

    await trx('departments')
      .insert(departments)
      .onConflict('name')
      .merge({
        desc: trx.raw('EXCLUDED.desc'),
        is_active: trx.raw('EXCLUDED.is_active'),
        updated_at: now,
      });
    // ---------- 1) Activities (UPSERT by name) ----------
    // Parents
    const parents = [
      {
        activity_parent: null,
        name: 'learning_and_development',
        desc: 'Learning & Development module',
        action: 'parent',
        // permission_sequence: 1,
        show_on_menu: false,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        activity_parent: null,
        name: 'marketing_content',
        desc: 'Marketing Content module',
        action: 'parent',
        // permission_sequence: 2,
        show_on_menu: false,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        activity_parent: null,
        name: 'chat_bot',
        desc: 'Chat Bot module',
        action: 'parent',
        // permission_sequence: 3,
        show_on_menu: false,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ];

    await trx('activities')
      .insert(parents)
      .onConflict('name')
      .merge({
        desc: trx.raw('EXCLUDED.desc'),
        action: trx.raw('EXCLUDED.action'),
        permission_sequence: trx.raw('EXCLUDED.permission_sequence'),
        show_on_menu: trx.raw('EXCLUDED.show_on_menu'),
        is_active: trx.raw('EXCLUDED.is_active'),
        updated_at: now,
      });

    // Get parent IDs
    const [ldParent] = await trx('activities')
      .select('id')
      .where({ name: 'learning_and_development' });
    const [mcParent] = await trx('activities')
      .select('id')
      .where({ name: 'marketing_content' });
    const [cbParent] = await trx('activities')
      .select('id')
      .where({ name: 'chat_bot' });

    // Children
    const children = [
      // L&D
      {
        activity_parent: ldParent.id,
        name: 'learning_and_development_visible',
        desc: 'Visible in menu',
        action: 'visible',
        permission_sequence: 1,
        show_on_menu: true,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        activity_parent: ldParent.id,
        name: 'learning_and_development_display',
        desc: 'Display content',
        action: 'display',
        permission_sequence: 2,
        show_on_menu: false,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        activity_parent: ldParent.id,
        name: 'learning_and_development_create',
        desc: 'Create content',
        action: 'create',
        permission_sequence: 3,
        show_on_menu: false,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        activity_parent: ldParent.id,
        name: 'learning_and_development_update',
        desc: 'Update content',
        action: 'update',
        permission_sequence: 4,
        show_on_menu: false,
        is_active: true,
        created_at: now,
        updated_at: now,
      },

      // Marketing Content
      {
        activity_parent: mcParent.id,
        name: 'marketing_content_visible',
        desc: 'Visible in menu',
        action: 'visible',
        permission_sequence: 1,
        show_on_menu: true,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        activity_parent: mcParent.id,
        name: 'marketing_content_display',
        desc: 'Display content',
        action: 'display',
        permission_sequence: 2,
        show_on_menu: false,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        activity_parent: mcParent.id,
        name: 'marketing_content_create',
        desc: 'Create content',
        action: 'create',
        permission_sequence: 3,
        show_on_menu: false,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        activity_parent: mcParent.id,
        name: 'marketing_content_update',
        desc: 'Update content',
        action: 'update',
        permission_sequence: 4,
        show_on_menu: false,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      // Chat Bot
      {
        activity_parent: cbParent.id, // No parent for CB children
        name: 'chat_bot_visible',
        desc: 'Visible in menu',
        action: 'visible',
        permission_sequence: 1,
        show_on_menu: true,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        activity_parent: cbParent.id, // No parent for CB children
        name: 'chat_bot_display',
        desc: 'Display content',
        action: 'display',
        permission_sequence: 2,
        show_on_menu: false,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        activity_parent: cbParent.id, // No parent for CB children
        name: 'chat_bot_create',
        desc: 'Create content',
        action: 'create',
        permission_sequence: 3,
        show_on_menu: false,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        activity_parent: cbParent.id, // No parent for CB children
        name: 'chat_bot_update',
        desc: 'Update content',
        action: 'update',
        permission_sequence: 4,
        show_on_menu: false,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ];

    await trx('activities')
      .insert(children)
      .onConflict('name')
      .merge({
        activity_parent: trx.raw('EXCLUDED.activity_parent'),
        desc: trx.raw('EXCLUDED.desc'),
        action: trx.raw('EXCLUDED.action'),
        permission_sequence: trx.raw('EXCLUDED.permission_sequence'),
        show_on_menu: trx.raw('EXCLUDED.show_on_menu'),
        is_active: trx.raw('EXCLUDED.is_active'),
        updated_at: now,
      });

    // ---------- 2) profile_activities (UPSERT by name) ----------
    const acts = await trx('activities')
      .select('id', 'name', 'action')
      .where(function () {
        this.where('name', 'like', 'learning_and_development_%')
          .orWhere('name', 'like', 'marketing_content_%')
          .orWhere('name', 'like', 'chat_bot_%');
      })
      .andWhereNot({ action: 'parent' });

    // Group actions -> ids by module prefix
    const groupByModule = acts.reduce((acc, a) => {
      const moduleName = a.name.startsWith('learning_and_development')
        ? 'learning_and_development'
        : a.name.startsWith('marketing_content')
          ? 'marketing_content'
          : a.name.startsWith('chat_bot')
            ? 'chat_bot'
            : 'other';

      if (!acc[moduleName]) acc[moduleName] = {};
      acc[moduleName][a.action] = a.id;
      return acc;
    }, {});

    const pgUuidArray = (ids) => `{${ids.join(',')}}`;

    const buildRowsFor = (moduleKey) => {
      const m = groupByModule[moduleKey] || {};
      const rows = [
        { suffix: 'display', actions: ['visible', 'display'] },
        { suffix: 'creator', actions: ['visible', 'display', 'create'] },
        { suffix: 'all', actions: ['visible', 'display', 'create', 'update'] },
      ].map(({ suffix, actions }) => {
        const ids = actions.map((a) => m[a]).filter(Boolean);
        return {
          name: `${moduleKey}_${suffix}`,
          act_ids: trx.raw(`'${pgUuidArray(ids)}'::uuid[]`),
          is_active: true,
          created_at: now,
          updated_at: now,
        };
      });
      return rows;
    };

    const profileRows = [
      ...buildRowsFor('learning_and_development'),
      ...buildRowsFor('marketing_content'),
      ...buildRowsFor('chat_bot'),
    ];

    await trx('profile_activities')
      .insert(profileRows)
      .onConflict('name')
      .merge({
        act_ids: trx.raw('EXCLUDED.act_ids'),
        is_active: true,
        updated_at: now,
      });

    // ---------- SUPER_USER in office_users ----------
    const hashedPassword = await hashAsync('123', 10);

    await trx('office_users')
      .insert({
        fullname: 'rafayasad',
        email: 'superuser@gmail.com',
        password: hashedPassword,
        department: 'All',
        user_role: 'SUPER_USER',
        is_active: true,
        created_at: now,
        updated_at: now,
      })
      .onConflict('email')
      .merge({
        fullname: 'rafayasad',
        password: hashedPassword,
        department: 'All',
        user_role: 'SUPER_USER',
        is_active: true,
        updated_at: now,
      });
  });

  console.log(
    'Seeded (departments + activities + profile_activities + super-user).'
  );
}
