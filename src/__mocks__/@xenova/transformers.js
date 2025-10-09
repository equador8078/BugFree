// Mock for @xenova/transformers for testing
const pipeline = jest.fn().mockImplementation(async (task, model) => {
  // Return a mock extractor function
  return async (text, options) => {
    // Return a mock embedding vector (384 dimensions for all-MiniLM-L6-v2)
    const mockEmbedding = new Array(384).fill(0).map(() => Math.random() - 0.5);
    
    return {
      data: mockEmbedding
    };
  };
});

module.exports = { pipeline };
