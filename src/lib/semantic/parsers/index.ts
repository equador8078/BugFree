// @ts-ignore - web-tree-sitter doesn't have proper types
import Parser from "web-tree-sitter";
import { createLogger } from "../../utils/logger";

const logger = createLogger('ParserManager');

// Tree-sitter parser instances
let treeSitterParser: any | null = null;
const languageParsers = new Map<string, any>();

export interface ParserConfig {
  languages: Array<{
    name: string;
    module: string;
  }>;
}

export const DEFAULT_PARSER_CONFIG: ParserConfig = {
  languages: [
    { name: 'python', module: 'tree-sitter-python' },
    { name: 'java', module: 'tree-sitter-java' },
    { name: 'cpp', module: 'tree-sitter-cpp' },
    { name: 'go', module: 'tree-sitter-go' },
    { name: 'rust', module: 'tree-sitter-rust' },
    { name: 'javascript', module: 'tree-sitter-javascript' },
    { name: 'typescript', module: 'tree-sitter-typescript' }
  ]
};

export async function initializeTreeSitter(config: ParserConfig = DEFAULT_PARSER_CONFIG): Promise<void> {
  if (treeSitterParser) return;
  
  try {
    logger.info('Initializing Tree-sitter parser');
    // @ts-ignore - web-tree-sitter init is async
    await Parser.init();
    // @ts-ignore - web-tree-sitter constructor
    treeSitterParser = new Parser();
    
    // Load language parsers
    for (const lang of config.languages) {
      try {
        const Language = await import(lang.module);
        const language = Language.default || Language;
        languageParsers.set(lang.name, language);
        logger.debug(`Loaded ${lang.name} parser`);
      } catch (error) {
        logger.warn(`Failed to load ${lang.name} parser`, error);
      }
    }
    
    logger.info('Tree-sitter parser initialized successfully');
  } catch (error) {
    logger.error('Failed to initialize Tree-sitter parser', error);
    throw new Error('Tree-sitter parser initialization failed - required for multi-language support');
  }
}

export function isTreeSitterSupported(language: string): boolean {
  return treeSitterParser !== null && languageParsers.has(language);
}

export function parseWithTreeSitter(content: string, language: string): any {
  if (!treeSitterParser || !languageParsers.has(language)) {
    return null;
  }
  
  try {
    const Language = languageParsers.get(language);
    treeSitterParser.setLanguage(Language);
    return treeSitterParser.parse(content);
  } catch (error) {
    logger.warn(`Tree-sitter parsing failed for ${language}`, error);
    return null;
  }
}

export function getSupportedLanguages(): string[] {
  return Array.from(languageParsers.keys());
}
