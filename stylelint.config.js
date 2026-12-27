/** @type {import('stylelint').Config} */
export default {
    extends: ['stylelint-config-standard'],
    plugins: ['stylelint-order'],
    ignoreFiles: ['**/dist/**', '**/build/**', '**/coverage/**', '**/node_modules/**'],
    rules: {
        // CSS Modules: class names are imported as JS identifiers
        'selector-class-pattern': '^[a-z][a-zA-Z0-9]*$',
        'order/properties-alphabetical-order': null,
    },
};
