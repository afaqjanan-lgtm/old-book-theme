import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

// Light mode: the aged tan pages of an old printed book, set in dark ink.
// Dark mode: the book's black cloth cover with tan lettering.
const { theme, problems } = makeColors({
  label: 'Old book',
  roles: { accent: '#6b3a12', danger: '#8c2318', success: '#3f5a24', warning: '#7a5208', pro: '#4e3366' },
  light: {
    gray: {
      anchors: {
        // The darkest tan where the app keeps every colored label readable.
        'surface-0': '#cdb490',
        'surface-1': '#d3ba97',
        'surface-2': '#d8c09f',
        'surface-3': '#d8c09f',
        'text-primary': '#140d06',
        'text-secondary': '#2a1d10',
        'text-muted': '#3d2c1a',
      },
    },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#121110',
        'surface-1': '#181614',
        'surface-2': '#1e1b18',
        'surface-3': '#24201c',
        'text-primary': '#d9c49c',
        'text-secondary': '#bca983',
        'text-muted': '#9d8c6d',
      },
    },
  },
})

// The reading column (Claude's replies and its tool steps) is the book's own paper, measured from its pages.
const colors = {
  ...theme,
  inputs: {
    ...theme.inputs,
    light: {
      ...theme.inputs?.light,
      'bg-assistant-message': '#a0845f',
      'text-assistant-message': '#0d0805',
      'bg-user-message': '#94784f',
      'text-user-message': '#0d0805',
    },
    dark: {
      ...theme.inputs?.dark,
      'bg-assistant-message': '#121110',
      'text-assistant-message': '#d9c49c',
      'bg-user-message': '#1f1b17',
      'text-user-message': '#e3d0aa',
    },
  },
} as typeof theme

const PLAIN: ThemeSetArgs = { colors }

const LOOK: ThemeSetArgs = {
  colors,
  style: {
    Text: { fontFamily: ['serif'], fontSize: 17, lineHeight: 28 },
    Heading: { fontFamily: ['serif'], fontWeight: 'semibold', letterSpacing: 1 },
    AssistantMessage: { backgroundColor: 'bg-assistant-message', color: 'text-assistant-message', paddingX: 16, paddingY: 6 },
    UserMessage: {
      backgroundColor: 'bg-user-message',
      color: 'text-user-message',
      borderColor: 'border-stronger',
      borderWidth: 1,
      radius: 3,
      paddingX: 16,
      paddingY: 12,
    },
    ToolUse: { fontFamily: ['serif'], backgroundColor: 'bg-assistant-message', color: 'text-assistant-message', paddingX: 16 },
  },
}

const KEY = 'isOn'

async function isOn($: EngineInterface) {
  return (await $.store.get(KEY)) !== false
}

async function apply($: EngineInterface, on: boolean) {
  if (!on) {
    await $.theme.clear()
    return
  }

  const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

  if (unpainted !== undefined) {
    $.ui.toast(unpainted)
  }

  let set

  try {
    set = await $.theme.set(LOOK)
  } catch (error) {
    // An app build that doesn't take `style` yet: keep the colors.
    $.ui.log(String(error))
    set = await $.theme.set(PLAIN)
  }

  if (!set.isDrawn) {
    $.ui.status(set.reason)
  }
}

async function toggle($: EngineInterface) {
  const next = !(await isOn($))
  await $.store.set(KEY, next)
  await apply($, next)
  return next
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'book', description: 'Turn the Old Book reading look on or off' })
    await apply($, await isOn($))

    return next(e)
  })

  on('command.run', { command: 'book' }, async $ => {
    const now = await toggle($)

    return { text: now ? 'Old Book look is on.' : 'Old Book look is off. Type /book to turn it back on.' }
  })

  // A switch in the desktop app's right-click menu.
  on('ui.render', { component: 'ContextMenu' }, async ($, e) => {
    const { Box, Button } = $.ui.resolve(e)
    const showing = await isOn($)

    return (
      <Box flexDirection="column">
        <Button key="old-book" onPress={() => void toggle($)}>
          {showing ? 'Turn off Old Book look' : 'Turn on Old Book look'}
        </Button>
      </Box>
    )
  })
}
