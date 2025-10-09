import { getChromaConfig } from '../../config/embeddings';
import type { CodeSymbol, CodeFile } from '../types';
import { createLogger } from '../../utils/logger';

// Global state for ChromaDB
let chromaClient: any = null;
let chromaCollection: any = null;
let isInitialized = false;
const logger = createLogger('ChromaDB');

// Initialize ChromaDB client
export async function initializeChromaDB(): Promise<void> {
  if (isInitialized) return;

  try {
    const config = getChromaConfig();
    
    // Dynamic import to handle ChromaDB
    const chromadb = await import('chromadb');
    
    chromaClient = new chromadb.ChromaClient({
      host: config.host,
      port: config.port
    });

    // Import the default embedding function
    const { DefaultEmbeddingFunction } = await import('@chroma-core/default-embed');
    const embeddingFunction = new DefaultEmbeddingFunction();

    // Create or get collection
    chromaCollection = await chromaClient.getOrCreateCollection({
      name: config.collectionName,
      embeddingFunction: embeddingFunction,
      metadata: {
        description: 'Codebase semantic embeddings for symbols and files'
      }
    });

    isInitialized = true;
    logger.info('ChromaDB initialized successfully');
  } catch (error) {
    logger.error('Failed to initialize ChromaDB', error);
    throw new Error(`ChromaDB initialization failed: ${error}`);
  }
}

// Store symbols in ChromaDB
export async function storeSymbolsInChromaDB(symbols: Map<string, CodeSymbol>): Promise<void> {
  await initializeChromaDB();

  logger.info(`Storing ${symbols.size} symbols in ChromaDB`);

  const ids: string[] = [];
  const documents: string[] = [];
  const metadatas: any[] = [];

  for (const [symbolId, symbol] of symbols) {
    ids.push(symbolId);
    documents.push(createSymbolDocument(symbol));
    metadatas.push({
      type: 'symbol',
      name: symbol.name,
      symbolType: symbol.type,
      filePath: symbol.filePath,
      startLine: symbol.startLine,
      endLine: symbol.endLine
    });
  }

  // Store in batches
  const batchSize = 100;
  for (let i = 0; i < ids.length; i += batchSize) {
    const batchIds = ids.slice(i, i + batchSize);
    const batchDocs = documents.slice(i, i + batchSize);
    const batchMetas = metadatas.slice(i, i + batchSize);

    await chromaCollection.add({
      ids: batchIds,
      documents: batchDocs,
      metadatas: batchMetas
    });
  }

  logger.info(`Successfully stored ${symbols.size} symbols in ChromaDB`);
}

// Store files in ChromaDB
export async function storeFilesInChromaDB(files: Map<string, CodeFile>): Promise<void> {
  await initializeChromaDB();

  const ids: string[] = [];
  const documents: string[] = [];
  const metadatas: any[] = [];

  for (const [fileId, file] of files) {
    ids.push(fileId);
    documents.push(createFileDocument(file));
    metadatas.push({
      type: 'file',
      path: file.path,
      language: getFileLanguage(file.path),
      lastModified: file.lastModified.toISOString()
    });
  }
  // Store in batches
  const batchSize = 100;
  for (let i = 0; i < ids.length; i += batchSize) {
    const batchIds = ids.slice(i, i + batchSize);
    const batchDocs = documents.slice(i, i + batchSize);
    const batchMetas = metadatas.slice(i, i + batchSize);

    await chromaCollection.add({
      ids: batchIds,
      documents: batchDocs,
      metadatas: batchMetas
    });
  }

  logger.info(`Successfully stored ${files.size} files in ChromaDB`);
}

// Search similar content in ChromaDB
export async function searchSimilarInChromaDB(query: string, nResults: number = 10, where?: any): Promise<any[]> {
  await initializeChromaDB();

  const results = await chromaCollection.query({
    queryTexts: [query],
    nResults,
    where
  });

  return results.documents[0].map((doc: string, index: number) => ({
    id: results.ids[0][index],
    document: doc,
    metadata: results.metadatas[0][index],
    distance: results.distances[0][index]
  }));
}

// Search symbols in ChromaDB
export async function searchSymbolsInChromaDB(query: string, nResults: number = 10): Promise<any[]> {
  return searchSimilarInChromaDB(query, nResults, { type: 'symbol' });
}

// Search files in ChromaDB
export async function searchFilesInChromaDB(query: string, nResults: number = 10): Promise<any[]> {
  return searchSimilarInChromaDB(query, nResults, { type: 'file' });
}

// Get item by ID from ChromaDB
export async function getByIdFromChromaDB(id: string): Promise<any> {
  await initializeChromaDB();

  const results = await chromaCollection.get({
    ids: [id]
  });

  if (results.ids.length === 0) return null;

  return {
    id: results.ids[0],
    document: results.documents[0],
    metadata: results.metadatas[0]
  };
}

// Delete items by IDs from ChromaDB
export async function deleteByIdsFromChromaDB(ids: string[]): Promise<void> {
  await initializeChromaDB();

  await chromaCollection.delete({
    ids
  });
}

// Clear ChromaDB collection
export async function clearChromaDBCollection(): Promise<void> {
  await initializeChromaDB();

  // Get all IDs and delete them
  const allResults = await chromaCollection.get();
  if (allResults.ids.length > 0) {
    await chromaCollection.delete({
      ids: allResults.ids
    });
  }
}

// Helper functions
function createSymbolDocument(symbol: CodeSymbol): string {
  return `${symbol.name}\n${symbol.signature}\n${symbol.documentation || ''}\n${symbol.context}`;
}

function createFileDocument(file: CodeFile): string {
  return `${file.path}\n${file.content.substring(0, 2000)}`;
}

function getFileLanguage(filePath: string): string {
  const extension = filePath.split('.').pop()?.toLowerCase();
  
  switch (extension) {
    case 'ts':
    case 'tsx':
      return 'typescript';
    case 'js':
    case 'jsx':
      return 'javascript';
    case 'py':
      return 'python';
    case 'java':
      return 'java';
    case 'go':
      return 'go';
    case 'rs':
      return 'rust';
    case 'php':
      return 'php';
    case 'rb':
      return 'ruby';
    case 'cs':
      return 'csharp';
    case 'cpp':
    case 'cc':
    case 'cxx':
      return 'cpp';
    case 'c':
      return 'c';
    case 'swift':
      return 'swift';
    case 'kt':
      return 'kotlin';
    case 'scala':
      return 'scala';
    case 'r':
      return 'r';
    case 'm':
      return 'objective-c';
    case 'vue':
      return 'vue';
    case 'svelte':
      return 'svelte';
    case 'html':
      return 'html';
    case 'css':
      return 'css';
    case 'scss':
    case 'sass':
      return 'scss';
    case 'less':
      return 'less';
    case 'json':
      return 'json';
    case 'yaml':
    case 'yml':
      return 'yaml';
    case 'xml':
      return 'xml';
    case 'md':
      return 'markdown';
    case 'sql':
      return 'sql';
    case 'sh':
    case 'bash':
      return 'bash';
    case 'ps1':
      return 'powershell';
    case 'dockerfile':
      return 'dockerfile';
    default:
      return 'unknown';
  }
}

// Close ChromaDB connection
export async function closeChromaDB(): Promise<void> {
  isInitialized = false;
  chromaClient = null;
  chromaCollection = null;
}
