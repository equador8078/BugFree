// Main indexer exports
export { default as SemanticCodeIndexer, indexCodebase, getIndex, findSymbols, findRelatedSymbols, getFileContext } from './indexer';
export { ContextRetrievalSystem, retrieveContext, getDebuggingContext, getTestingContext, getImplementationContext, getRelatedCode } from './context-retrieval';
export { 
  initializeChromaDB, 
  storeSymbolsInChromaDB, 
  storeFilesInChromaDB, 
  searchSimilarInChromaDB, 
  searchSymbolsInChromaDB, 
  searchFilesInChromaDB,
  clearChromaDBCollection 
} from './vectorDB/chromadb-service';
export { 
  generateEmbedding, 
  generateEmbeddings, 
  generateEmbeddingsBatch, 
  getEmbeddingDimensions, 
  getEmbeddingModel 
} from './vectorDB/embedding-service';
export type * from './types';

// Component exports
export { discoverCodeFiles, detectLanguage, DEFAULT_CONFIG } from './file-discovery';
export { initializeTreeSitter, parseWithTreeSitter, isTreeSitterSupported, getSupportedLanguages } from './parsers';
export { ExtractorFactory, BaseSymbolExtractor, JavaScriptExtractor, TypeScriptExtractor, PythonExtractor, GenericExtractor } from './extractors';
export { generateSymbolId, generateFileId, safeExtractSignature, extractJSDoc, extractContext, extractNodeName, mapNodeTypeToSymbolType } from './utils';
