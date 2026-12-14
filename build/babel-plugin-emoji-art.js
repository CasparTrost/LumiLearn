/**
 * Babel plugin: emoji shown in the UI become pixel-art pictures.
 *
 * The app shows several hundred different emoji in some forty files —
 * item pictures in the games, labels, buttons. Instead of touching every
 * render site, this rewrites JSX at build time: every child of an HTML
 * element (lowercase tag) or of a fragment is passed through __emoji(),
 * which swaps each emoji that has a picture in public/sprites/emoji for an
 * <img> and leaves everything else exactly as it was (see
 * src/lib/emojiArt.jsx).
 *
 * Only children of HTML elements are touched, never props: a component
 * that receives a label string still gets the string and does with it what
 * it likes; the emoji turns into a picture where that component finally
 * puts the text into an element. Elements whose children must stay plain
 * text (SVG <text>, <option>, <title>, <textarea>, …) are skipped, as is
 * emoji used outside JSX (speech, canvas drawing, document.title).
 */
const SKIP_TAGS = new Set(['text', 'tspan', 'textPath', 'title', 'option', 'optgroup', 'textarea', 'style', 'script'])
const HAS_EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}|:px-[a-z0-9-]+:/u
const HELPER = '__emoji'
const SOURCE = '/src/lib/emojiArt.jsx'

export default function emojiArtPlugin({ types: t }) {
  const inSrc = state => {
    // with / on every system: on Windows Babel gives backslashes, and the
    // dev server then drew system emoji where the live site has pictures
    const file = (state.filename ?? '').replace(/\\/g, '/')
    return file.includes('/src/') && !file.endsWith('/lib/emojiArt.jsx')
  }
  const tagOf = node => {
    const name = node.openingElement.name
    return name.type === 'JSXIdentifier' ? name.name
      : name.type === 'JSXMemberExpression' && name.object.type === 'JSXIdentifier'
        && name.object.name === 'motion' ? name.property.name
      : null
  }
  const wrapChildren = (path, state) => {
    let changed = false
    const children = path.node.children.map(child => {
      if (child.type === 'JSXText') {
        if (!HAS_EMOJI.test(child.value)) return child
        // Same whitespace rules React applies to JSX text
        const built = t.react.buildChildren(t.jsxElement(
          t.jsxOpeningElement(t.jsxIdentifier('x'), []), t.jsxClosingElement(t.jsxIdentifier('x')), [child],
        ))
        if (!built.length) return child
        changed = true
        return t.jsxExpressionContainer(t.callExpression(t.identifier(HELPER), [built[0]]))
      }
      if (child.type === 'JSXExpressionContainer') {
        const e = child.expression
        if (e.type === 'JSXEmptyExpression' || e.type === 'JSXElement' || e.type === 'JSXFragment'
            || e.type === 'NumericLiteral' || e.type === 'BooleanLiteral' || e.type === 'NullLiteral') return child
        if (e.type === 'StringLiteral' && !HAS_EMOJI.test(e.value)) return child
        if (e.type === 'TemplateLiteral' && e.expressions.length === 0 && !HAS_EMOJI.test(e.quasis[0].value.cooked)) return child
        if (e.type === 'CallExpression' && e.callee.type === 'Identifier' && e.callee.name === HELPER) return child
        changed = true
        return t.jsxExpressionContainer(t.callExpression(t.identifier(HELPER), [e]))
      }
      return child
    })
    if (changed) {
      path.node.children = children
      state.emojiUsed = true
    }
  }

  return {
    name: 'emoji-art',
    visitor: {
      Program: {
        exit(path, state) {
          if (!state.emojiUsed) return
          path.unshiftContainer('body', t.importDeclaration(
            [t.importSpecifier(t.identifier(HELPER), t.identifier(HELPER))],
            t.stringLiteral(SOURCE),
          ))
        },
      },
      JSXElement(path, state) {
        if (!inSrc(state)) return
        // HTML elements, and framer-motion's animated HTML elements
        // (motion.div, motion.button …), which render plain HTML too — the
        // first version skipped those, ~480 places kept system emoji
        const tag = tagOf(path.node)
        if (!tag || !/^[a-z]/.test(tag) || SKIP_TAGS.has(tag)) return
        wrapChildren(path, state)
      },
      // <>Wie viel Uhr ist es? 🕐</> ends up as text in some element too;
      // only not inside SVG text and the like
      JSXFragment(path, state) {
        if (!inSrc(state)) return
        const host = path.findParent(p => p.isJSXElement())
        const tag = host && tagOf(host.node)
        if (tag && SKIP_TAGS.has(tag)) return
        wrapChildren(path, state)
      },
    },
  }
}
