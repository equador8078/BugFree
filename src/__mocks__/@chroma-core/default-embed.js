// Mock for @chroma-core/default-embed
class MockDefaultEmbeddingFunction {
  constructor() {
    this.name = 'default-embed';
  }

  async generate(texts) {
    // Return mock embeddings (384 dimensions for all-MiniLM-L6-v2)
    return texts.map(() => new Array(384).fill(0).map(() => Math.random()));
  }
}

module.exports = {
  DefaultEmbeddingFunction: MockDefaultEmbeddingFunction
};
