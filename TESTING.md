# Testing Guide

This document provides comprehensive information about testing both the React Native OTA Update module and the Node.js API server.

## Test Coverage

Both projects have comprehensive test suites with the following coverage targets:
- **Branches**: 80%
- **Functions**: 80%
- **Lines**: 80%
- **Statements**: 80%

## Mobile Module Testing

### Test Structure

The mobile module tests are located in `mobile/src/__tests__/` and include:

- **OTAError.test.ts**: Tests for error handling and custom error classes
- **VersionManager.test.ts**: Tests for version comparison and validation utilities
- **FileManager.test.ts**: Tests for file operations and bundle management
- **NetworkManager.test.ts**: Tests for network requests and download functionality
- **OTAUpdate.test.ts**: Tests for the main OTA update orchestration logic

### Running Tests

```bash
cd mobile

# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch
```

### Test Configuration

The mobile module uses Jest with the following configuration:
- **Preset**: `react-native` for React Native compatibility
- **Test Environment**: Node.js (for unit tests)
- **Coverage**: HTML, LCOV, and text reports
- **Mocking**: React Native modules and external dependencies

### Mocked Dependencies

- `react-native-fs`: File system operations
- `react-native-zip-archive`: Archive operations
- `react-native`: Native modules and platform detection
- `fetch`: Network requests

## API Server Testing

### Test Structure

The API server tests are located in `api/src/__tests__/` and include:

- **Storage Provider Tests**: Tests for all storage implementations
  - `LocalStorageProvider.test.js`
  - `GoogleCloudStorageProvider.test.js`
  - `AWSS3StorageProvider.test.js`
  - `StorageFactory.test.js`
- **Controller Tests**: Tests for API endpoints
  - `UpdateController.test.js`
- **Middleware Tests**: Tests for authentication and validation
  - `auth.test.js`
  - `validation.test.js`
- **Configuration Tests**: Tests for configuration loading
  - `config/index.test.js`
- **Route Tests**: Tests for API routing
  - `routes/index.test.js`

### Running Tests

```bash
cd api

# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch
```

### Test Configuration

The API server uses Jest with the following configuration:
- **Test Environment**: Node.js
- **Coverage**: HTML, LCOV, and text reports
- **Mocking**: External services and file system operations

### Mocked Dependencies

- `@google-cloud/storage`: Google Cloud Storage operations
- `aws-sdk`: AWS S3 operations
- `fs`: File system operations
- `winston`: Logging operations

## Test Categories

### Unit Tests

- **Individual component testing**: Each class and function is tested in isolation
- **Mock dependencies**: External dependencies are mocked to ensure isolated testing
- **Edge cases**: Error conditions and boundary cases are thoroughly tested

### Integration Tests

- **API endpoint testing**: Full request/response cycle testing
- **Storage provider testing**: End-to-end storage operations
- **Configuration testing**: Environment variable loading and validation

### Error Handling Tests

- **Network errors**: Connection failures, timeouts, and invalid responses
- **File system errors**: Permission issues, disk space, and file corruption
- **Validation errors**: Invalid input data and malformed requests
- **Authentication errors**: Invalid tokens and unauthorized access

## Test Data

### Mock Data

- **Version strings**: Various valid and invalid version formats
- **File metadata**: Size, modification dates, and content types
- **API responses**: Success and error responses from external services
- **Configuration objects**: Valid and invalid configuration scenarios

### Test Files

- **Bundle files**: Mock JavaScript bundles for testing
- **Metadata files**: Version information and update details
- **Configuration files**: Environment-specific settings

## Continuous Integration

### GitHub Actions

Both projects can be integrated with GitHub Actions for automated testing:

```yaml
name: Test Suite
on: [push, pull_request]
jobs:
  test-mobile:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'
      - run: cd mobile && npm ci && npm test
      
  test-api:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'
      - run: cd api && npm ci && npm test
```

### Coverage Reporting

Coverage reports are generated in multiple formats:
- **HTML**: Interactive coverage report in `coverage/index.html`
- **LCOV**: Machine-readable format for CI/CD integration
- **Text**: Console output for quick reference

## Best Practices

### Test Organization

- **Descriptive names**: Test names clearly describe what is being tested
- **Single responsibility**: Each test focuses on one specific behavior
- **Arrange-Act-Assert**: Clear test structure with setup, execution, and verification

### Mocking Strategy

- **External dependencies**: All external services and libraries are mocked
- **File system**: File operations are mocked to avoid side effects
- **Network requests**: HTTP requests are mocked for predictable testing

### Error Testing

- **Exception handling**: All error conditions are tested
- **Error messages**: Error messages are validated for clarity
- **Error codes**: Specific error codes are tested for proper categorization

## Debugging Tests

### Common Issues

1. **Mock not working**: Ensure mocks are properly configured and reset between tests
2. **Async operations**: Use proper async/await or Promise handling
3. **Test isolation**: Ensure tests don't depend on each other

### Debug Commands

```bash
# Run specific test file
npm test -- OTAUpdate.test.ts

# Run tests with verbose output
npm test -- --verbose

# Run tests matching pattern
npm test -- --testNamePattern="should download bundle"
```

## Performance Testing

### Load Testing

For API performance testing, consider using tools like:
- **Artillery**: Load testing framework
- **k6**: Modern load testing tool
- **Apache Bench**: Simple HTTP benchmarking

### Memory Testing

- **Memory leaks**: Monitor memory usage during long-running tests
- **Resource cleanup**: Ensure proper cleanup of resources after tests

## Coverage Reports

### Viewing Coverage

1. **HTML Report**: Open `coverage/index.html` in a web browser
2. **Console Output**: Coverage summary is displayed after test runs
3. **CI Integration**: Coverage reports can be uploaded to services like Codecov

### Coverage Goals

- **Minimum**: 80% coverage across all metrics
- **Target**: 90% coverage for critical components
- **Critical paths**: 100% coverage for error handling and edge cases

## Conclusion

Both projects have comprehensive test suites that ensure reliability, maintainability, and correctness. The tests cover all major functionality, error conditions, and edge cases, providing confidence in the codebase quality.

For questions or issues with testing, please refer to the individual project documentation or create an issue in the repository.
