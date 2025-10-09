// Mock for tree-sitter-typescript
module.exports = {
  default: {
    name: 'typescript',
    // Mock language object with proper structure
    nodeTypeInfo: jest.fn(),
    nodeTypeIdForName: jest.fn(),
    nodeTypeName: jest.fn()
  }
};
