const tseslint = require('typescript-eslint');

const interop = (module) => module.default ?? module;
const sonarjs = interop(require('eslint-plugin-sonarjs'));
const unicorn = interop(require('eslint-plugin-unicorn'));
const importX = interop(require('eslint-plugin-import-x'));
const { blocks } = require('./eslint-sonar.rules.json');

const PLUGIN_NAMESPACES = { importX: 'import-x', typescriptEslint: '@typescript-eslint' };
const TYPED_PROJECTS = ["./tsconfig.test.json", "./tsconfig.primitives.json"];

const javascriptPlugins = { sonarjs, unicorn, [PLUGIN_NAMESPACES.importX]: importX, [PLUGIN_NAMESPACES.typescriptEslint]: tseslint.plugin };
const typescriptPlugins = { ...javascriptPlugins };
const typescriptParserOptions = { project: TYPED_PROJECTS, tsconfigRootDir: __dirname };

module.exports = blocks.map((block) => ({
  files: block.files,
  ignores: block.ignores,
  languageOptions: block.javascript
    ? { parser: tseslint.parser }
    : { parser: tseslint.parser, parserOptions: typescriptParserOptions },
  plugins: block.javascript ? javascriptPlugins : typescriptPlugins,
  rules: block.rules,
}));
