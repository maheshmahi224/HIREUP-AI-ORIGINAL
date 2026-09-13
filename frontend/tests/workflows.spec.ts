import { expect, test, type Page } from '@playwright/test';
import { assessResume, matchJobKeywords } from '../src/lib/resumeQuality';

const content = {
  personal: { name: 'Alex Morgan', email: 'alex@example.com', phone: '9876543210', jobTitle: 'Product Designer', location: 'Bengaluru' },
  summary: 'Product designer with experience in user research and accessible interfaces, collaborating with engineers to build useful and thoughtful products.',
  experience: [{ company: 'Studio North', role: 'Designer', startDate: '2023', endDate: 'Present', highlights: ['Reduced setup time by 30% through user research.'] }],
  education: [{ institution: 'Design College', degree: 'Bachelor of Design' }],
  projects: [{ name: 'Finance app', description: 'Designed an accessible finance experience.' }],
  skills: ['Figma', 'Research', 'Prototyping'],
};
async function mockApi(page: Page, options: { failSave?: boolean; failList?: boolean; unauthenticated?: boolean; empty?: boolean } = {}) {
  let resume = { _id: 'r1', title: 'Product Designer', templateId: 'classic', content, paymentState: 'unpaid', downloadCount: 0, createdAt: '2026-09-01T10:00:00Z', updatedAt: '2026-09-12T10:00:00Z' };
  let resumes = options.empty ? [] : [resume];
  const writes: Array<{ path: string; body: any }> = [];
  await page.route(url => url.pathname.startsWith('/api/'), async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace('/api', '');
    const method = request.method();
    const body = request.postDataJSON();
    const respond = (data: unknown, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(status >= 400 ? { error: { message: data } } : { data }) });
    if (method !== 'GET') writes.push({ path, body });
    if (path === '/auth/session') return options.unauthenticated ? respond('Sign in required', 401) : respond({ user: { id: 'u1', name: 'Alex Morgan', email: 'alex@example.com', role: 'user' }, csrfToken: 'test-csrf' });
    if (path === '/profile') return respond({ profile: { personal: content.personal, sections: { skills: content.skills, experience: content.experience, education: content.education } } });
    if (path === '/resumes' && method === 'GET') return options.failList ? respond('Temporary connection problem', 503) : respond({ resumes });
    if (path === '/resumes' && method === 'POST') { resume = { ...resume, ...body }; resumes = [resume]; return respond({ resume }, 201); }
    if (path === '/resumes/r1' && method === 'PATCH') { if (options.failSave) return respond('Could not save', 503); resume = { ...resume, ...body }; return respond({ resume }); }
    if (path === '/resumes/r1' && method === 'GET') return respond({ resume });
    if (path === '/resumes/r1/duplicate') { resumes.push({ ...resume, _id: 'r2', title: resume.title + ' (copy)' }); return respond({ resume: resumes[1] }); }
    if (path === '/resumes/r1' && method === 'DELETE') { resumes = []; return route.fulfill({ status: 204 }); }
    if (path === '/payments/check-entitlement') return respond({ isCurrentStatePaid: true, contentHash: 'test-hash' });
    if (path === '/payments/authorize-download') return respond({ authorized: true, contentHash: 'test-hash' });
    if (path === '/ai/extract') return respond({ extracted: { ...content, internships: [{ company: 'Intern Co', role: 'Intern', highlights: ['Built a prototype'] }], certifications: ['Design certificate'], awards: ['Design award'], achievements: ['Won a design challenge'], languages: ['English'], missingFields: [] } });
    if (path === '/ai-tools/check-grammar') return respond({ corrected: 'Designed an accessible product.', issues: [{ original: 'design a product', suggestion: 'Designed an accessible product.', explanation: 'Use consistent tense.' }], score: 90 });
    if (path === '/ai-tools/translate') return respond({ translatedResume: { ...content, summary: 'Designer produit expérimenté.', experience: [{ ...content.experience[0], highlights: ['Amélioration de 30 %.'] }] }, targetLanguage: 'French' });
    if (path === '/ai-tools/generate-summary') return respond({ summary: 'Thoughtful designer who creates accessible products.' });
    if (path === '/support/tickets') return respond({ tickets: [] });
    if (path === '/auth/logout') return route.fulfill({ status: 204 });
    return respond('Unexpected test endpoint: ' + path, 501);
  });
  return writes;
}
async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
}

test('workspace, template gallery, and navigation fit the viewport', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await mockApi(page);
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: /Welcome/ })).toBeVisible();
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('dashboard.png'), fullPage: true });
  if (info.project.name === 'mobile') {
    await page.getByRole('button', { name: 'Open navigation' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('dialog').getByRole('link', { name: 'Templates' }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();
  } else await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Templates' }).click();
  await page.getByRole('textbox', { name: 'Search templates' }).fill('quiet');
  await expect(page.getByRole('heading', { name: 'Quiet Blue' })).toBeVisible();
  await noOverflow(page);
  expect(errors).toEqual([]);
});

test('creation carries profile data into the selected template', async ({ page }) => {
  const writes = await mockApi(page);
  await page.goto('/builder?template=quiet-blue');
  await page.getByLabel('Resume name').fill('Design application');
  await page.getByRole('button', { name: 'Continue to editor' }).click();
  await expect(page).toHaveURL(/editor\/r1/);
  await expect(page.getByLabel('Resume name')).toHaveValue('Design application');
  const created = writes.find(w => w.path === '/resumes')!.body;
  expect(created.templateId).toBe('quiet-blue');
  expect(created.content.experience[0].company).toBe('Studio North');
  await noOverflow(page);
});

test('AI draft retains internships, certifications, awards, and achievements', async ({ page }) => {
  const writes = await mockApi(page);
  await page.goto('/ai');
  await page.getByLabel('Your career notes').fill('Alex Morgan, product designer. Worked as a design intern and won a design challenge.');
  await page.getByRole('button', { name: 'Generate my first draft' }).click();
  await expect(page.getByRole('heading', { name: 'Review before you continue.' })).toBeVisible();
  await page.getByRole('button', { name: 'Continue to editor' }).click();
  await expect(page).toHaveURL(/editor\/r1/);
  const created = writes.find(w => w.path === '/resumes')!.body.content;
  expect(created.experience).toHaveLength(2);
  expect(created.certifications).toEqual([{ name: 'Design certificate' }]);
  expect(created.awards).toHaveLength(2);
});

test('editor renders bullets, grammar results, translation, and review', async ({ page }, info) => {
  await mockApi(page);
  await page.goto('/editor/r1?tab=ai');
  await page.locator('.v2-ai-tool-card').filter({ hasText: 'Check Grammar' }).click();
  await page.getByLabel('Text to Check').fill('We design a product for people.');
  await page.getByRole('button', { name: 'AB Check Grammar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Suggested revision' })).toBeVisible();
  await expect(page.locator('.v2-ai-result')).toContainText('Designed an accessible product.');
  await page.locator('.v2-ai-tool-card').filter({ hasText: 'Translate Resume' }).click();
  await page.getByRole('button', { name: 'Translate to French' }).click();
  await page.getByRole('button', { name: 'Apply translation' }).click();
  await page.getByRole('button', { name: 'Review', exact: true }).click();
  await expect(page.getByText('Resume content checklist')).toBeVisible();
  await page.getByLabel('Job description').fill('Product designer with Figma accessibility and research skills.');
  await expect(page.getByText(/keyword coverage/)).toBeVisible();
  await noOverflow(page);
  if (info.project.name === 'mobile') await page.getByRole('button', { name: 'A4 Preview' }).click();
  await expect(page.locator('.resume-paper')).toContainText('Amélioration de 30 %.');
  await page.screenshot({ path: info.outputPath('editor.png'), fullPage: true });
});

test('autosave failure is visible and blocks export', async ({ page }) => {
  const writes = await mockApi(page, { failSave: true });
  await page.goto('/editor/r1');
  await page.getByLabel('Resume name').fill('Unsaved changes');
  await expect(page.getByText('Changes not saved', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Download PDF/ }).filter({ visible: true }).click();
  await expect(page.getByRole('heading', { name: 'Save before exporting' })).toBeVisible();
  expect(writes.some(w => w.path === '/payments/authorize-download')).toBe(false);
});

test('export saves the latest changes before authorization', async ({ page }) => {
  const writes = await mockApi(page);
  await page.addInitScript(() => { window.print = () => { document.documentElement.dataset.printed = 'yes'; }; });
  await page.goto('/editor/r1');
  await page.getByLabel('Resume name').fill('Export version');
  await page.getByRole('button', { name: /Download PDF/ }).filter({ visible: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-printed', 'yes');
  expect(writes.findIndex(w => w.path === '/resumes/r1')).toBeLessThan(writes.findIndex(w => w.path === '/payments/authorize-download'));
});

test('resume library supports search and duplication', async ({ page }) => {
  await mockApi(page);
  await page.goto('/resumes');
  await page.getByRole('button', { name: 'Duplicate Product Designer' }).click();
  await expect(page.getByRole('heading', { name: 'Product Designer (copy)' })).toBeVisible();
  await page.getByLabel('Search resumes').fill('nothing matches');
  await expect(page.getByRole('heading', { name: 'No matching resumes' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(page.getByRole('heading', { name: 'Product Designer', exact: true })).toBeVisible();
});

test('empty and failed libraries are distinct', async ({ page }) => {
  await mockApi(page, { failList: true });
  await page.goto('/resumes');
  await expect(page.getByRole('heading', { name: 'Couldn’t load your resumes' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
});

test('public pages remain readable at narrow widths', async ({ page }, info) => {
  await mockApi(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Big dreams/ })).toBeVisible();
  for (const asset of ['resume', 'campus']) { const img = page.locator(`img[src="/images/indian-students-${asset}.png"]`); await img.scrollIntoViewIfNeeded(); await expect.poll(() => img.evaluate((node: HTMLImageElement) => node.naturalWidth)).toBe(1536); }
  await page.screenshot({ path: info.outputPath('landing.png'), fullPage: true });
  for (const width of [320, 768, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/', '/signup', '/builder', '/profile', '/support']) {
      await page.goto(path);
      await page.locator('h1').first().waitFor();
      await noOverflow(page);
    }
  }
});

test('quality checks are bounded and exclude customization from keyword matching', () => {
  expect(assessResume({}).score).toBe(0);
  expect(assessResume(content).score).toBe(100);
  expect(matchJobKeywords({ summary: 'Figma Figma', customization: { fontFamily: 'Python' } }, 'Figma Python Python')).toMatchObject({ score: 50, matched: ['figma'], missing: ['python'] });
  expect(matchJobKeywords({}, 'the and with')).toMatchObject({ score: null, terms: [] });
});
