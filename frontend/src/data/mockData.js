export const ACCENT_THEMES = [
  { id: 'sage', name: 'WhatsApp Teal', hex: '#00a884', rgb: '0 168 132', ink: '#ffffff' },
  { id: 'slate', name: 'Calm Blue', hex: '#5386c7', rgb: '83 134 199', ink: '#ffffff' },
  { id: 'lavender', name: 'Muted Iris', hex: '#7c6fa8', rgb: '124 111 168', ink: '#ffffff' },
  { id: 'stone', name: 'Warm Sand', hex: '#9b8c72', rgb: '155 140 114', ink: '#ffffff' },
  { id: 'rose', name: 'Dusty Rose', hex: '#b86f7c', rgb: '184 111 124', ink: '#ffffff' },
]

export const WALLPAPERS = [
  {
    id: 'pure',
    name: 'Classic Matte',
    kind: 'solid',
    className: '',
    style: { background: 'var(--bg-chat)' },
  },
  {
    id: 'dots',
    name: 'Soft Dots',
    kind: 'pattern',
    className: 'wallpaper-dots',
    style: { backgroundColor: 'var(--bg-chat)' },
  },
  {
    id: 'grid',
    name: 'Fine Grid',
    kind: 'pattern',
    className: 'wallpaper-grid',
    style: { backgroundColor: 'var(--bg-chat)' },
  },
  {
    id: 'obsidian-mesh',
    name: 'Calm Mist',
    kind: 'mesh',
    className: '',
    style: {
      background:
        'radial-gradient(at 20% 20%, rgba(0,168,132,0.08) 0px, transparent 50%), radial-gradient(at 80% 80%, rgba(83,134,199,0.08) 0px, transparent 50%), var(--bg-chat)',
    },
  },
  {
    id: 'deep-ocean',
    name: 'Quiet Slate',
    kind: 'mesh',
    className: '',
    style: {
      background:
        'radial-gradient(at 15% 85%, rgba(100,116,139,0.12) 0px, transparent 52%), radial-gradient(at 85% 15%, rgba(56,112,140,0.1) 0px, transparent 50%), var(--bg-chat)',
    },
  },
  {
    id: 'warm-dusk',
    name: 'Warm Dusk',
    kind: 'mesh',
    className: '',
    style: {
      background:
        'radial-gradient(at 20% 25%, rgba(155,140,114,0.12) 0px, transparent 50%), radial-gradient(at 80% 75%, rgba(184,111,124,0.08) 0px, transparent 50%), var(--bg-chat)',
    },
  },
]

export const QUICK_EMOJIS = ['🔥', '❤️', '😂', '🚀', '💯', '👀', '👏', '🤯', '✨', '🎯', '🙏', '⚡']
