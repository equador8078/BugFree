// Mock for tree-sitter-javascript
module.exports = {
  default: {
    name: 'javascript',
    // Mock language object with proper structure
    nodeTypeInfo: jest.fn(),
    nodeTypeIdForName: jest.fn(),
    nodeTypeName: jest.fn()
  }
};
