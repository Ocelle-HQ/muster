/** @param {{type: 'dark' | 'light', background: string, text: string, muted: string, accent: string}} palette */
function codeTheme({ type, background, text, muted, accent }) {
  return {
    name: `ocelle-${type}`,
    type,
    colors: {
      'editor.background': background,
      'editor.foreground': text,
      'editorGroupHeader.tabsBackground': background,
      'titleBar.activeBackground': background,
      'titleBar.activeForeground': text,
      'tab.activeBackground': background,
      'tab.activeForeground': text,
      'tab.activeBorderTop': accent,
    },
    tokenColors: [
      { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: muted, fontStyle: 'italic' } },
      { scope: ['string', 'constant', 'entity.name.tag', 'support.constant', 'entity.other.attribute-name'], settings: { foreground: accent } },
      { scope: ['keyword', 'storage', 'entity.name.function', 'support.function'], settings: { foreground: text, fontStyle: 'bold' } },
    ],
  };
}

export const codeThemes = [
  codeTheme({ type: 'dark', background: '#211f1a', text: '#f1eee8', muted: '#a39d92', accent: '#e0a23a' }),
  codeTheme({ type: 'light', background: '#e7e3db', text: '#15130f', muted: '#5e584f', accent: '#754e11' }),
];
