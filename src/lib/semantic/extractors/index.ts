import { BaseSymbolExtractor } from "./base-extractor";
import { JavaScriptExtractor } from "./javascript-extractor";
import { TypeScriptExtractor } from "./typescript-extractor";
import { PythonExtractor } from "./python-extractor";
import { GenericExtractor } from "./generic-extractor";

export class ExtractorFactory {
  private static extractors = new Map<string, BaseSymbolExtractor>([
    ['javascript', new JavaScriptExtractor()],
    ['typescript', new TypeScriptExtractor()],
    ['python', new PythonExtractor()],
  ]);

  static getExtractor(language: string): BaseSymbolExtractor {
    const extractor = this.extractors.get(language);
    if (extractor) {
      return extractor;
    }
    
    // Return generic extractor for unsupported languages
    return new GenericExtractor();
  }

  static getSupportedLanguages(): string[] {
    return Array.from(this.extractors.keys());
  }

  static addExtractor(language: string, extractor: BaseSymbolExtractor): void {
    this.extractors.set(language, extractor);
  }
}

export { BaseSymbolExtractor } from "./base-extractor";
export { JavaScriptExtractor } from "./javascript-extractor";
export { TypeScriptExtractor } from "./typescript-extractor";
export { PythonExtractor } from "./python-extractor";
export { GenericExtractor } from "./generic-extractor";
