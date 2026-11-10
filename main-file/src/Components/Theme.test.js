const fs = require('fs');
const path = require('path');
const postcss = require('postcss');

const themePath = path.join(__dirname, 'Theme.css');
const themeSource = fs.readFileSync(themePath, 'utf8');
const themeRoot = postcss.parse(themeSource, { from: themePath });
const settingsPath = path.join(__dirname, 'Settings.css');
const settingsSource = fs.readFileSync(settingsPath, 'utf8');
const settingsRoot = postcss.parse(settingsSource, { from: settingsPath });
const darkRules = [];
themeRoot.walkRules(rule => {
  if (rule.selectors?.every(selector => selector.trim().startsWith("html[data-theme='dark']"))) {
    darkRules.push(rule);
  }
});

describe('LigTAS shared dark theme', () => {
  test('the dark search field leaves room for suggestions below the control', () => {
    const searchField = darkRules.find(rule => rule.selector.endsWith('.global-search.settings-search)'));
    expect(searchField).toBeDefined();
    expect(searchField.nodes.some(node => node.prop === 'overflow' && ['hidden', 'clip'].includes(node.value))).toBe(false);
  });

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
      '.global-search.search-bar',
      '.profile-window__activity > div > p',
      '.app-status-banner',
      '.app-refresh-button',
      '.dashboard-map-action',
      '.ra-analytics-empty',
      '.ec-directory > header',
      '.support-immediate',
    ].forEach(selector => expect(selectors).toContain(selector));
  });

  test('Settings dark notices and status indicators use semantic colors without changing light surfaces', () => {
    const settingsRules = [];
    settingsRoot.walkRules(rule => settingsRules.push(rule));
    const darkSelectors = settingsRules.map(rule => rule.selector).filter(selector => selector.startsWith('.settings-dark '));
    expect(darkSelectors).toContain('.settings-dark .settings-password-note');
    expect(darkSelectors).toContain('.settings-dark .settings-system-card .settings-system-status.is-healthy');
    expect(darkSelectors).toContain('.settings-dark .settings-system-card .settings-system-status.is-warning');

    const declarationsFor = selector => {
      const rule = settingsRules.find(candidate => candidate.selector === selector);
      return Object.fromEntries(rule.nodes.filter(node => node.type === 'decl').map(node => [node.prop, node.value]));
    };
    expect(declarationsFor('.settings-password-note').background).toBe('#fffde7');
    expect(declarationsFor('.settings-dark .settings-password-note').background).toBe('#3b2d19');
    expect(declarationsFor('.settings-dark .settings-system-card .settings-system-status.is-healthy').color).toBe('#a8ebc3');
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
