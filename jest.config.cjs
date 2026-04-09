module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.cjs'],
  moduleNameMapper: {
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
    '\\.(svg|png|jpg|jpeg|gif|ico)$': '<rootDir>/src/__mocks__/fileMock.js',
    '^react-hot-toast$': '<rootDir>/src/__mocks__/react-hot-toast.js',
  },
  // Babel config inline + configFile:false evita el conflicto entre
  // babel.config.js (ESM) y babel.config.cjs que coexisten en el repo
  transform: {
    '^.+\\.(js|jsx)$': ['babel-jest', {
      configFile: false,
      babelrc: false,
      presets: [
        ['@babel/preset-env', { targets: { node: 'current' } }],
        ['@babel/preset-react', { runtime: 'automatic' }],
      ],
      plugins: ['./babel-plugin-import-meta.cjs'],
    }],
  },
  testMatch: [
    '<rootDir>/src/**/__tests__/**/*.{js,jsx}',
    '<rootDir>/src/**/*.{spec,test}.{js,jsx}',
  ],
  testPathIgnorePatterns: ['/node_modules/', '/dist/'],
  // Only collect coverage for files that have dedicated tests
  collectCoverageFrom: [
    'src/context/**/*.{js,jsx}',
    'src/components/ConfirmModal.jsx',
    'src/components/PrivateRoute.jsx',
    'src/components/Sidebar.jsx',
    'src/components/StatusBadge.jsx',
    'src/pages/DashboardPage.jsx',
    'src/pages/LoginPage.jsx',
    'src/pages/UsersPage.jsx',
    'src/services/api.js',
    'src/services/authService.js',
    'src/services/userService.js',
  ],
  coverageThreshold: {
    global: { branches: 60, functions: 70, lines: 70, statements: 70 },
  },
  coverageReporters: ['text', 'lcov', 'html', 'json-summary'],
}
