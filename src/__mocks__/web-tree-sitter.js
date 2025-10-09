// Mock for web-tree-sitter for testing
const Parser = jest.fn().mockImplementation(() => ({
  setLanguage: jest.fn(),
  parse: jest.fn().mockImplementation((content) => {
    // Create a mock AST based on content analysis
    const lines = content.split('\n');
    const children = [];
    
    // Look for various TypeScript/JavaScript patterns
    lines.forEach((line, index) => {
      const trimmedLine = line.trim();
      
      // Function declarations: function name() {}
      if (trimmedLine.includes('function') && trimmedLine.includes('(')) {
        const nameMatch = trimmedLine.match(/function\s+(\w+)/);
        if (nameMatch) {
          const identifierNode = createIdentifierNode(nameMatch[1], index);
          children.push(createFunctionNode(identifierNode, index));
        }
      }
      
      // Class declarations: class Name {}
      if (trimmedLine.includes('class') && trimmedLine.includes('{')) {
        const nameMatch = trimmedLine.match(/class\s+(\w+)/);
        if (nameMatch) {
          const identifierNode = createIdentifierNode(nameMatch[1], index);
          children.push(createClassNode(identifierNode, index));
        }
      }
      
      // Interface declarations: interface Name {}
      if (trimmedLine.includes('interface') && trimmedLine.includes('{')) {
        const nameMatch = trimmedLine.match(/interface\s+(\w+)/);
        if (nameMatch) {
          const identifierNode = createIdentifierNode(nameMatch[1], index);
          children.push(createInterfaceNode(identifierNode, index));
        }
      }
      
      // Type declarations: type Name = ...
      if (trimmedLine.includes('type') && trimmedLine.includes('=')) {
        const nameMatch = trimmedLine.match(/type\s+(\w+)/);
        if (nameMatch) {
          const identifierNode = createIdentifierNode(nameMatch[1], index);
          children.push(createTypeNode(identifierNode, index));
        }
      }
      
      // Arrow function declarations: const name = () => {}
      if (trimmedLine.includes('const') && trimmedLine.includes('=') && trimmedLine.includes('=>')) {
        const nameMatch = trimmedLine.match(/const\s+(\w+)/);
        if (nameMatch) {
          const identifierNode = createIdentifierNode(nameMatch[1], index);
          children.push(createVariableNode(identifierNode, index));
        }
      }
      
      // Export declarations: export function name() {}
      if (trimmedLine.includes('export') && trimmedLine.includes('function')) {
        const nameMatch = trimmedLine.match(/export\s+function\s+(\w+)/);
        if (nameMatch) {
          const identifierNode = createIdentifierNode(nameMatch[1], index);
          children.push(createFunctionNode(identifierNode, index));
        }
      }
    });
    
    // Helper functions to create consistent node structures
    function createIdentifierNode(name, index) {
      return {
        type: 'identifier',
        text: name,
        startPosition: { row: index, column: 0 },
        endPosition: { row: index, column: name.length },
        children: [],
        childForFieldName: jest.fn().mockReturnValue(null)
      };
    }
    
    function createFunctionNode(identifierNode, index) {
      return {
        type: 'function_declaration',
        children: [identifierNode],
        startPosition: { row: index, column: 0 },
        endPosition: { row: index + 1, column: 0 },
        childForFieldName: jest.fn().mockImplementation((field) => {
          if (field === 'name') return identifierNode;
          return null;
        })
      };
    }
    
    function createClassNode(identifierNode, index) {
      return {
        type: 'class_declaration',
        children: [identifierNode],
        startPosition: { row: index, column: 0 },
        endPosition: { row: index + 1, column: 0 },
        childForFieldName: jest.fn().mockImplementation((field) => {
          if (field === 'name') return identifierNode;
          return null;
        })
      };
    }
    
    function createInterfaceNode(identifierNode, index) {
      return {
        type: 'interface_declaration',
        children: [identifierNode],
        startPosition: { row: index, column: 0 },
        endPosition: { row: index + 1, column: 0 },
        childForFieldName: jest.fn().mockImplementation((field) => {
          if (field === 'name') return identifierNode;
          return null;
        })
      };
    }
    
    function createTypeNode(identifierNode, index) {
      return {
        type: 'type_alias_declaration',
        children: [identifierNode],
        startPosition: { row: index, column: 0 },
        endPosition: { row: index + 1, column: 0 },
        childForFieldName: jest.fn().mockImplementation((field) => {
          if (field === 'name') return identifierNode;
          return null;
        })
      };
    }
    
    function createVariableNode(identifierNode, index) {
      return {
        type: 'variable_declaration',
        children: [identifierNode],
        startPosition: { row: index, column: 0 },
        endPosition: { row: index + 1, column: 0 },
        childForFieldName: jest.fn().mockImplementation((field) => {
          if (field === 'name') return identifierNode;
          return null;
        })
      };
    }
    
    return {
      rootNode: {
        type: 'program',
        children,
        startPosition: { row: 0, column: 0 },
        endPosition: { row: lines.length, column: 0 }
      }
    };
  })
}));

Parser.init = jest.fn().mockResolvedValue();

module.exports = Parser;
