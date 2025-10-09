const { createDefaultPreset } = require("ts-jest");

const tsJestTransformCfg = createDefaultPreset().transform;

/** @type {import("jest").Config} **/
module.exports = {
  testEnvironment: "node",
  setupFilesAfterEnv: ["<rootDir>/src/__tests__/setup.ts"],
  transform: {
    '^.+\\.(ts|tsx)$': ['ts-jest', {
      useESM: true
    }],
  },
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
    "^@xenova/transformers$": "<rootDir>/src/__mocks__/@xenova/transformers.js",
    "^web-tree-sitter$": "<rootDir>/src/__mocks__/web-tree-sitter.js",
    "^tree-sitter-javascript$": "<rootDir>/src/__mocks__/tree-sitter-javascript.js",
    "^tree-sitter-typescript$": "<rootDir>/src/__mocks__/tree-sitter-typescript.js",
    "^@chroma-core/default-embed$": "<rootDir>/src/__mocks__/@chroma-core/default-embed.js"
  },
  moduleFileExtensions: ["ts", "tsx", "js", "jsx", "json", "node"],
  transformIgnorePatterns: [
    "node_modules/(?!(@xenova/transformers)/)"
  ],
  extensionsToTreatAsEsm: ['.ts', '.tsx'],
  testEnvironmentOptions: {
    nodeOptions: '--experimental-vm-modules'
  },
  testEnvironment: 'node',
  testMatch: [
    '**/__tests__/**/*.test.(ts|tsx|js)',
    '**/*.(test|spec).(ts|tsx|js)'
  ],
  testPathIgnorePatterns: [
    '/node_modules/',
    '/src/__tests__/setup.ts'
  ]
};