/** @type {import('jest').Config} */
export default {
  testEnvironment: 'jsdom',
  setupFilesAfterFramework: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: {
    '\.(css|less|scss|sass)$': 'identity-obj-proxy',
    '\.(svg|png|jpg|jpeg|gif|ico)$': '<rootDir>/src/__mocks__/fileMock.js',
    '^react-hot-toast$': '<rootDir>/src/__mocks__/react-hot-toast.js',
  },
  transform: {
    '^.+\.(js|jsx)$': 'babel-jest',
  },
  testMatch: [
    '<rootDir>/src/**/__tests__/**/*.{js,jsx}',
    '<rootDir>/src/**/*.{spec,test}.{js,jsx}',
  ],
  testPathIgnorePatterns: ['/node_modules/', '/dist/'],
  collectCoverageFrom: [
    'src/**/*.{js,jsx}',
    '!src/main.jsx',
    '!src/**/__mocks__/**',
    '!src/**/__tests__/**',
    // Archivos de licencia: UI estática sin lógica testeable
    '!src/license.js',
    '!src/components/LicenseGate.jsx',
    '!src/components/LicenseExpiredScreen.jsx',
  ],
  coverageThreshold: {
    global: { branches: 60, functions: 70, lines: 70, statements: 70 },
  },
  coverageReporters: ['text', 'lcov', 'html'],
}
