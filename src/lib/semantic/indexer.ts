import type { CodeSymbol, CodeFile, SemanticIndex } from "./types";
import { 
  indexCodebase,
  getIndex,
  findSymbols,
  findRelatedSymbols,
  getFileContext
} from "./analyzers";

// Legacy class wrapper for backward compatibility
export class SemanticCodeIndexer {
  async indexCodebase(projectPath: string): Promise<SemanticIndex> {
    return indexCodebase(projectPath);
  }

  getIndex(): SemanticIndex {
    return getIndex();
  }

  findSymbols(query: string, type?: string): CodeSymbol[] {
    return findSymbols(query, type);
  }

  findRelatedSymbols(symbolId: string): CodeSymbol[] {
    return findRelatedSymbols(symbolId);
  }

  getFileContext(fileId: string): CodeFile | undefined {
    return getFileContext(fileId);
  }
}

// Export the main function directly
export { indexCodebase } from "./analyzers";
export { getIndex, findSymbols, findRelatedSymbols, getFileContext } from "./analyzers";

// Export types
export type { CodeSymbol, CodeFile, SemanticIndex } from "./types";

// Default export
export default SemanticCodeIndexer;
