const fs = require('fs');
const path = require('path');
const postcss = require('postcss');

const themePath = path.join(__dirname, 'Theme.css');
const themeSource = fs.readFileSync(themePath, 'utf8');
const themeRoot = postcss.parse(themeSource, { from: themePath });
const darkRules = [];
themeRoot.walkRules(rule => {
  if (rule.selectors?.every(selector => selector.trim().startsWith("html[data-theme='dark']"))) {
    darkRules.push(rule);
  }
});

describe('LigTAS shared dark theme', () => {
  test('remaining module surfaces and global search use dark theme tokens', () => {
    const selectors = darkRules.map(rule => rule.selector).join('\n');
    [
      '.rm-report-area',
      '.ra-panel',
      '.mm-workspace',
      '.target-option',
      '.ec-metrics',
      '.um-account-tabs',
      '.al-controls',
      '.global-search-options',
      '.app-status-banner',
      '.app-refresh-button',
      '.dashboard-map-action',
      '.ra-analytics-empty',
      '.ec-directory > header',
      '.support-immediate',
    ].forEach(selector => expect(selectors).toContain(selector));
  });

  test('dark module rules stay scoped to dark mode and leave map tiles alone', () => {
    const darkSection = themeSource.split('/* Shared dark surfaces for modules whose original light styles are intentionally retained. */')[1];
    expect(darkSection).toBeTruthy();
    const parsedSection = postcss.parse(darkSection, { from: themePath });
    parsedSection.walkRules(rule => {
      rule.selectors?.forEach(selector => expect(selector.trim()).toMatch(/^html\[data-theme='dark'\]/));
    });
    expect(darkSection).not.toMatch(/\.leaflet-tile\b|\.mm-map-canvas\b|\.mm-map-artwork\b/);
  });

  test('analytics surfaces and audit text do not force light colors with important flags', () => {
    const forcedLightDeclarations = [];
    for (const fileName of ['Reports_Analytics.css', 'Audit_Logs.css']) {
      const root = postcss.parse(fs.readFileSync(path.join(__dirname, fileName), 'utf8'), { from: fileName });
      root.walkDecls(decl => {
        if (/^(background|background-color|color|border|border-color|box-shadow)$/i.test(decl.prop)
          && decl.important
          && /\.ra-main|\.ra-metric-card|\.ra-panel|\.al-action-cell/.test(decl.parent.selector)) {
          forcedLightDeclarations.push(`${decl.parent.selector} ${decl.prop}`);
        }
      });
    }
    expect(forcedLightDeclarations).toEqual([]);
  });
});
