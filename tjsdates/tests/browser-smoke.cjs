const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { createServer } = require('node:http');
const path = require('node:path');
const { test, before, after } = require('node:test');
const { chromium } = require('playwright');
const mockSupabase = require('./mock-supabase.cjs');

const root = path.resolve(__dirname, '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png' };
let browser, server, origin;

before(async () => {
  server = createServer(async (request, response) => {
    const pathname = new URL(request.url, 'http://localhost').pathname;
    const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
    try {
      const body = await readFile(file);
      response.writeHead(200, { 'Content-Type': mime[path.extname(file)] ?? 'application/octet-stream' }).end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  origin = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({ ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH } : {}) });
});
after(async () => {
  try { await browser?.close(); } finally {
    if (server) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});

async function scenario(options, exercise) {
  const width = options.width ?? 1280;
  const context = await browser.newContext({
    serviceWorkers: 'block', locale: 'es-MX', reducedMotion: 'reduce',
    viewport: { width, height: options.height ?? 900 },
    ...(width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}),
  });
  const unexpected = [];
  try {
    await context.addInitScript(mockSupabase, options);
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin === origin) return route.continue();
      if (url.hostname === 'cdn.jsdelivr.net' && url.pathname.startsWith('/npm/@supabase/supabase-js@')) {
        return route.fulfill({ contentType: 'text/javascript', body: '// Supabase is injected by the local fixture.' });
      }
      if (url.hostname === 'ipwho.is') return route.fulfill({ json: { success: true, country_code: 'MX' } });
      if (url.hostname === 'api.frankfurter.dev') return route.fulfill({ json: { rates: { MXN: 18.5 } } });
      return route.abort(); // Never reach production or external services.
    });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    page.on('pageerror', e => unexpected.push(e.stack));
    page.on('response', res => {
      if (res.url().startsWith(origin) && res.status() >= 400 && ['document', 'script', 'stylesheet'].includes(res.request().resourceType())) {
        unexpected.push(res.status() + ' ' + new URL(res.url()).pathname);
      }
    });
    await page.goto(origin);
    await page.locator('#startupGate').waitFor({ state: 'hidden' });
    await page.locator('#app.t93-ready').waitFor({ state: 'attached' });
    await exercise(page, context);
    assert.deepEqual(unexpected, [], 'browser errors or missing local script/style');
  } finally { await context.close(); }
}

const calls = page => page.evaluate(() => window.__tjsFixture.calls);
async function fitsViewport(page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(overflow <= 1, 'document has horizontal overflow: ' + overflow);
}

test('guest landing and keyboard auth entry at 390 px', async () => {
  await scenario({ width: 390, height: 844 }, async page => {
    await page.locator('#landing h1').waitFor();
    await fitsViewport(page);
    const enter = page.locator('#landing button').filter({ hasText: /Iniciar sesión/i }).first();
    await enter.focus();
    await page.keyboard.press('Enter');
    await page.locator('#authEmail').waitFor();
    assert.ok(await page.getByLabel('Correo electrónico').isVisible());
    assert.ok(await page.getByLabel('Contraseña', { exact: true }).isVisible());
    assert.ok(await page.locator('#authStatus').getAttribute('role') === 'status');
  });
});

test('signup rejects missing consent before SDK and shows confirmation for accepted registration', async () => {
  await scenario({ width: 768 }, async page => {
    await page.locator('#landing button').filter({ hasText: 'Crear cuenta' }).first().click();
    await page.locator('#authEmail').fill('Demo@Example.test');
    await page.locator('#authPass').fill('QA-only-password-1');
    const year = new Date().getFullYear();
    await page.locator('#authBirth').fill(year - 10 + '-01-01');
    await page.locator('#ageCheck').check();
    await page.locator('#authSubmit').click();
    await page.locator('#authStatus').filter({ hasText: /18 años/ }).waitFor();
    await page.locator('#authBirth').fill('2000-01-01');
    await page.locator('#authSubmit').click();
    await page.locator('#authStatus').filter({ hasText: /Términos/ }).waitFor();
    assert.equal((await calls(page)).filter(x => x.method === 'signup').length, 0);
    await page.locator('#termsCheck').check();
    await page.locator('#authSubmit').click();
    await page.locator('#emailConfirmationAddress').filter({ hasText: 'demo@example.test' }).waitFor();
    assert.equal(await page.locator('#authPass').inputValue(), '');
    assert.equal(await page.locator('#confirmationResend').isDisabled(), true);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'emailConfirmationTitle');
    const signups = (await calls(page)).filter(x => x.method === 'signup');
    assert.equal(signups.length, 1);
    assert.deepEqual(signups[0].args.options.data, {
      birth_date: '2000-01-01', confirmed_18_plus: true, accepted_terms: true, accepted_privacy: true, legal_document_version: '1.0',
    });
    await page.locator('#confirmationEdit').click();
    assert.equal(await page.evaluate(() => document.activeElement.id), 'authEmail');
    await fitsViewport(page);
  });
});

test('invalid login stays on auth; valid fixture login opens discovery and logout restores guest', async () => {
  await scenario({}, async page => {
    await page.locator('#landing button').filter({ hasText: 'Iniciar sesión' }).first().click();
    await page.locator('#authEmail').fill('demo@example.test');
    await page.locator('#authPass').fill('only-wrong-test-password');
    await page.locator('#authSubmit').click();
    await page.locator('#authStatus.err').waitFor();
    assert.equal(await page.locator('#app').isVisible(), false);
    await page.locator('#authPass').fill('QA-only-password-1');
    await page.locator('#authPass').press('Enter');
    await page.locator('#currentCard').getByText(/Perfil de prueba/).first().waitFor();
    assert.equal(await page.locator('#adminNav').isVisible(), false);
    await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).first().click();
    await page.locator('#landing h1').waitFor();
    assert.equal(await page.locator('#app').isVisible(), false);
    assert.equal((await calls(page)).filter(x => x.method === 'logout').length, 1);
  });
});

test('mobile account can navigate to match inbox and send a mocked message by keyboard', async () => {
  await scenario({ signedIn: true, width: 390, height: 844 }, async page => {
    await page.locator('#currentCard').getByText(/Perfil de prueba/).first().waitFor();
    await fitsViewport(page);
    const matchTab = page.locator('#app nav button:visible').filter({ hasText: /Matches/ }).first();
    if (await matchTab.isVisible()) await matchTab.click();
    else {
      await page.getByRole('button', { name: /Más/ }).first().click();
      await page.locator('.tjs-mobile-menu button').filter({ hasText: /Matches/ }).first().click();
    }
    await page.locator('#matchesGrid button').filter({ hasText: 'Match de prueba' }).first().click();
    await page.locator('#chatInput').fill('Mensaje local de prueba');
    await page.locator('#chatInput').press('Enter');
    await page.locator('#chatBox').getByText('Mensaje local de prueba').waitFor();
    const send = (await calls(page)).filter(x => x.name === 'send_message');
    assert.equal(send.length, 1);
    assert.equal(send[0].args.p_body, 'Mensaje local de prueba');
    assert.equal(await page.locator('#chatInput').inputValue(), '');
    await fitsViewport(page);
  });
});


test('onboarding without FaceDetector submits a valid private photo for manual review once', async () => {
  await scenario({ signedIn: true, needsOnboarding: true, width: 390, height: 844 }, async page => {
    await page.locator('#onboarding').waitFor();
    await page.locator('#obName').fill('Cuenta QA');
    await page.locator('#onboardingContinue').click();
    await page.locator('#tjsFaceStatus').filter({ hasText: /sube una foto/i }).waitFor();
    assert.equal((await calls(page)).filter(x => x.name === 'complete_my_onboarding').length, 0);
    const data = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 320;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#52304f';
      ctx.fillRect(0, 0, 320, 320);
      return canvas.toDataURL('image/png').split(',')[1];
    });
    await page.locator('#tjsFaceInput').setInputFiles({
      name: 'fixture.png', mimeType: 'image/png', buffer: Buffer.from(data, 'base64'),
    });
    await page.locator('#tjsFaceStatus').filter({ hasText: /revisión manual/ }).waitFor();
    const interests = page.locator('#obInterestPicker button');
    for (let i = 0; i < 3; i++) await interests.nth(i).click();
    await page.locator('#onboardingContinue').dblclick();
    await page.locator('#currentCard').getByText(/Perfil de prueba/).first().waitFor();
    const writes = (await calls(page)).filter(x => x.method === 'upload' || ['register_my_profile_photo', 'complete_my_onboarding'].includes(x.name));
    assert.deepEqual(writes.map(x => x.name ?? x.method), ['upload', 'register_my_profile_photo', 'complete_my_onboarding']);
    assert.equal(writes[0].bucket, 'profile-photos');
    assert.equal(writes[0].options.upsert, false);
    assert.equal(writes[1].args.p_storage_path, writes[0].storagePath);
    assert.deepEqual(writes[2].args.p_interest_ids, [1, 2, 3]);
    assert.equal((await calls(page)).filter(x => x.method === 'table:insert' && x.table === 'profile_photos').length, 0);
  });
});

test('real discovery reaction shows a reciprocal Match and issues one fixture RPC', async () => {
  await scenario({ signedIn: true, startWithoutMatch: true }, async page => {
    await page.locator('#currentCard').getByText(/Perfil de prueba/).first().waitFor();
    await page.getByRole('button', { name: 'Me gusta', exact: true }).first().click();
    await page.locator('#modalBody').getByRole('heading', { name: /Hicieron Match/ }).waitFor();
    const [{ args }] = (await calls(page)).filter(x => x.name === 'create_like');
    const fixtureId = await page.evaluate(() => window.__tjsFixture.candidate.id);
    assert.deepEqual(args, { target_user: fixtureId, p_like_type: 'like' });
    assert.equal((await calls(page)).filter(x => x.name === 'create_like').length, 1);
    await page.locator('#modalBody').getByRole('button', { name: /Enviar mensaje/ }).click();
    await page.locator('#matchesGrid button').filter({ hasText: 'Match de prueba' }).first().waitFor();
  });
});

test('location update sends a fixture coordinate and refreshes discovery without displaying coordinates', async () => {
  await scenario({ signedIn: true }, async (page, context) => {
    await page.locator('#currentCard').getByText(/Perfil de prueba/).first().waitFor();
    await context.grantPermissions(['geolocation'], { origin });
    await context.setGeolocation({ latitude: 32.5187, longitude: -117.0104, accuracy: 100 });
    const button = page.locator('button:visible').filter({ hasText: /(Actualizar|Guardar) ubicación/ }).first();
    if (!(await button.isVisible())) await page.locator('.t92-user').click();
    const initial = (await calls(page)).filter(x => x.name === 'get_discovery_candidates').length;
    await button.click();
    await page.locator('#toast').filter({ hasText: /Ubicación guardada/ }).waitFor();
    await page.waitForFunction(count => window.__tjsFixture.calls.filter(x => x.name === 'get_discovery_candidates').length > count, initial);
    const locations = (await calls(page)).filter(x => x.name === 'set_my_location');
    assert.equal(locations.length, 1);
    assert.deepEqual(locations[0].args, { lat: 32.5187, lon: -117.0104, p_city: 'Tijuana', p_zone: null });
    assert.doesNotMatch(await page.locator('#app').innerText(), /32\.5187|117\.0104/);
  });
});
