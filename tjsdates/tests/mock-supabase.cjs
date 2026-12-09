/* Playwright injects a fresh copy of this fixture into each localhost browser context. */
module.exports = function mockSupabase(options) {
  if (options.needsOnboarding) Object.defineProperty(window, 'FaceDetector', { value: undefined, configurable: true });
  const today = '2026-12-09T16:00:00Z';
  const user = { id: '00000000-0000-4000-8000-000000000001', email: 'demo@example.test' };
  const candidate = {
    id: '00000000-0000-4000-8000-000000000002', display_name: 'Perfil de prueba', age: 26,
    city: 'Tijuana', bio: 'Bio de prueba', approximate_distance_km: 4, relationship_goal: 'amistad',
    is_verified: true,
  };
  const match = {
    match_id: '00000000-0000-4000-8000-000000000003',
    conversation_id: '00000000-0000-4000-8000-000000000004',
    other_user_id: candidate.id, display_name: 'Match de prueba', city: 'Tijuana', matched_at: today,
  };
  const session = { user, access_token: 'localhost-qa-token' };
  let currentSession = options.signedIn ? session : null;
  const calls = [], listeners = [], messages = [], photos = [];
  const result = (data = null, error = null) => ({ data, error });
  const profile = {
    id: user.id, onboarding_complete: !options.needsOnboarding, display_name: 'Cuenta de prueba', city: 'Tijuana',
    birth_date: '2000-01-01', account_state: 'active', created_at: today,
  };
  const preferences = { min_age: 18, max_age: 42, max_distance_km: 30, genders: ['woman'] };
  let matchExists = !options.startWithoutMatch, swiped = false;
  const rpcReads = {
    get_my_account_state: () => [{ account_state: 'active' }],
    get_my_admin_role: () => null,
    get_my_plan: () => [{ plan_id: 'free', plan_name: 'Gratis', plan_rank: 0 }],
    get_my_rewind_state: () => [],
    get_like_center: () => [],
    get_my_profile_editor: () => [{ ...profile, interest_ids: [] }],
    get_discovery_candidates: () => options.noCandidates || swiped ? [] : [candidate],
    get_my_matches: () => matchExists ? [match] : [],
    get_my_match_inbox: () => matchExists ? [match] : [],
    get_conversation_messages: () => messages,
    get_public_profile_detail: () => [candidate],
  };
  const rpcWrites = {
    create_like: () => { matchExists = true; swiped = true; return [{ match_created: true }]; },
    create_pass: () => { swiped = true; return []; },
    send_message: ({ cid, p_body }) => {
      if (cid !== match.conversation_id || !p_body) throw new Error('Unexpected fixture message');
      messages.push({ id: 'mock-message-' + messages.length, sender_id: user.id, body: p_body, created_at: today });
    },
    set_my_location: () => null,
    complete_my_onboarding: args => { profile.onboarding_complete = true; profile.display_name = args.p_display_name; },
    register_my_profile_photo: ({ p_storage_path }) => photos.push({ id: 'mock-photo', user_id: user.id, storage_path: p_storage_path, position: 0, is_primary: true, moderation_status: 'pending' }),
  };
  const tables = {
    profiles: [profile], preferences: [preferences], messages, profile_photos: photos,
    interests: ['Lectura', 'Cine', 'Correr'].map((name_es, index) => ({ id: index + 1, name_es })),
    plans: [{ id: 'free', name: 'Gratis', rank: 0, monthly_price: 0 }, { id: 'plus', name: 'TJ Plus', rank: 1, monthly_price: 13 }],
  };
  function query(table) {
    let single = false;
    const builder = {
      then(resolve, reject) {
        const rows = tables[table] ?? [];
        return Promise.resolve(result(single ? rows[0] ?? null : rows)).then(resolve, reject);
      },
    };
    for (const method of ['select', 'eq', 'neq', 'in', 'is', 'or', 'order', 'limit', 'range', 'gt', 'gte', 'lt', 'lte', 'not', 'filter', 'contains']) {
      builder[method] = () => builder;
    }
    for (const method of ['single', 'maybeSingle']) builder[method] = () => { single = true; return builder; };
    for (const method of ['insert', 'update', 'upsert', 'delete']) {
      builder[method] = (...args) => {
        calls.push({ method: 'table:' + method, table, args });
        return builder;
      };
    }
    return builder;
  }
  const emit = event => listeners.forEach(fn => fn(event, currentSession));
  const auth = {
    getSession: async () => result({ session: currentSession }),
    getUser: async () => result({ user: currentSession?.user ?? null }),
    onAuthStateChange(fn) { listeners.push(fn); return { data: { subscription: { unsubscribe() {} } } }; },
    async signUp(args) { calls.push({ method: 'signup', args }); return result({ user, session: null }); },
    async resend(args) { calls.push({ method: 'resend', args }); return result({}); },
    async signInWithPassword(args) {
      calls.push({ method: 'login', args });
      if (args.password !== 'QA-only-password-1') return result(null, { message: 'Invalid login credentials', code: 'invalid_credentials', status: 400 });
      currentSession = session;
      emit('SIGNED_IN');
      return result({ user, session });
    },
    async signOut() { calls.push({ method: 'logout' }); currentSession = null; emit('SIGNED_OUT'); return result(); },
  };
  const closed = { on() { return this; }, subscribe() { return this; }, send: async () => 'ok' };
  window.__tjsFixture = { calls, candidate, match };
  window.supabase = { createClient: () => ({
    auth, from: query, channel: () => Object.create(closed), removeChannel: async () => 'ok',
    rpc: async (name, args) => {
      calls.push({ method: 'rpc', name, args });
      const method = rpcReads[name] ?? rpcWrites[name];
      return result(method ? method(args) : name.startsWith('get_') ? [] : null);
    },
    functions: { invoke: async () => result({}) },
    storage: { from: bucket => ({
      upload: async (storagePath, blob, opts) => {
        calls.push({ method: 'upload', bucket, storagePath, contentType: blob.type, options: opts });
        await new Promise(resolve => setTimeout(resolve, 120));
        return result({ path: storagePath });
      },
      remove: async () => result([]),
      createSignedUrl: async () => result({ signedUrl: '/icon.svg' }),
      createSignedUrls: async paths => result(paths.map(path => ({ path, signedUrl: '/icon.svg' }))),
    }) },
  }) };
};
