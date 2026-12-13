const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

function loadTypeScript(relativePath, mocks = {}) {
  const filename = path.resolve(__dirname, '..', relativePath);
  const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;
  const instance = new Module(filename, module);
  instance.filename = filename;
  instance.paths = Module._nodeModulePaths(path.dirname(filename));
  instance.require = (id) =>
    Object.hasOwn(mocks, id) ? mocks[id] : Module.prototype.require.call(instance, id);
  instance._compile(compiled, filename);
  return instance.exports;
}

const { REPORT_PALETTES, REPORT_TEMPLATES } = loadTypeScript('lib/report-templates.ts');
const journey = {
  id: 'sample',
  title: 'Morning <walk> & coffee',
  kind: 'travel',
  createdAt: '2026-01-01T09:00:00Z',
  endedAt: '2026-01-01T10:00:00Z',
  tags: ['outdoors'],
  entries: [
    {
      id: 'entry-1',
      createdAt: '2026-01-01T09:30:00Z',
      text: 'A quiet street',
      tags: ['sunrise'],
      media: [],
      cost: { mode: 'metro', amount: 6 },
    },
  ],
};

test('PDF export renders all three templates with matching palette and escaped content', async () => {
  const printed = [];
  const pdf = loadTypeScript('lib/journey-pdf.ts', {
    'expo-constants': { __esModule: true, default: {} },
    'expo-file-system': {},
    'expo-file-system/legacy': {},
    'expo-image-manipulator': {},
    'expo-print': { printAsync: async ({ html }) => printed.push(html) },
    'expo-sharing': {},
    'expo-video-thumbnails': {},
    'react-native': { Platform: { OS: 'web' } },
    '@/lib/journey-stats': {
      computeJourneyStats: () => ({
        distanceKm: 2.4,
        durationMs: 3600000,
        avgSpeedKmh: 2.4,
        locationPoints: 0,
      }),
      formatDateTime: (iso) => iso.slice(0, 16),
      formatDuration: () => '1 hour',
      formatLocationLabel: () => '',
      getJourneyEntryLocations: () => [],
      getJourneyTrackLocations: () => [],
      kindLabel: () => 'Travel',
    },
    '@/lib/local-log': { logLocalError: () => {} },
    '@/lib/report-templates': { REPORT_PALETTES },
    '@/lib/reverse-geocode': {},
    '@/lib/track-utils': {},
  });

  for (const template of REPORT_TEMPLATES) {
    await pdf.exportJourneyPdf(journey, (key) => key, template);
  }

  assert.equal(printed.length, 3);
  for (const [index, template] of REPORT_TEMPLATES.entries()) {
    const html = printed[index];
    assert.ok(html.includes(REPORT_PALETTES[template].accentSoftBg));
    assert.ok(html.includes(REPORT_PALETTES[template].accent));
    assert.ok(html.includes('Morning &lt;walk&gt; &amp; coffee'));
    assert.ok(html.includes('A quiet street'));
    assert.ok(html.includes('review.html.costTitle'));
    assert.ok(html.includes('review.reportFooter'));
    assert.ok(!html.includes('Morning <walk> & coffee'));
  }
});
