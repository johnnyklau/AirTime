/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/src/core'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
};
