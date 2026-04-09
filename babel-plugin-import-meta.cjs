/**
 * Babel plugin that replaces `import.meta` with `({env:{}})` so Jest (CJS mode)
 * can parse Vite source files that use `import.meta.env.VITE_*`.
 */
module.exports = function importMetaEnvPlugin(api) {
  const t = api.types
  return {
    visitor: {
      MetaProperty(path) {
        if (
          path.node.meta.name === 'import' &&
          path.node.property.name === 'meta'
        ) {
          path.replaceWith(
            t.objectExpression([
              t.objectProperty(
                t.identifier('env'),
                t.objectExpression([])
              ),
            ])
          )
        }
      },
    },
  }
}
