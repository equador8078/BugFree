import { BaseSymbolExtractor } from "./base-extractor";
import type { CodeSymbol } from "../types";

export class TypeScriptExtractor extends BaseSymbolExtractor {
  extractSymbols(content: string, filePath: string, relativePath: string, tree: any, lines: string[]): CodeSymbol[] {
    const symbols: CodeSymbol[] = [];
    
    this.walkTree(tree.rootNode, (node) => {
      if (node.type === 'function_declaration') {
        const symbol = this.extractSymbolFromNode(node, content, filePath, relativePath, lines);
        if (symbol) {
          symbol.type = 'function';
          symbols.push(symbol);
        }
      } else if (node.type === 'class_declaration') {
        const symbol = this.extractSymbolFromNode(node, content, filePath, relativePath, lines);
        if (symbol) {
          symbol.type = 'class';
          symbols.push(symbol);
        }
      } else if (node.type === 'interface_declaration') {
        const symbol = this.extractSymbolFromNode(node, content, filePath, relativePath, lines);
        if (symbol) {
          symbol.type = 'interface';
          symbols.push(symbol);
        }
      } else if (node.type === 'type_alias_declaration') {
        const symbol = this.extractSymbolFromNode(node, content, filePath, relativePath, lines);
        if (symbol) {
          symbol.type = 'variable'; // Map type alias to variable
          symbols.push(symbol);
        }
      } else if (node.type === 'variable_declaration') {
        const declarator = node.childForFieldName('declarator');
        if (declarator && declarator.type === 'variable_declarator') {
          const name = declarator.childForFieldName('name')?.text;
          if (name) {
            const symbol = this.extractSymbolFromNode(node, content, filePath, relativePath, lines);
            if (symbol) {
              symbol.name = name;
              symbol.type = 'variable';
              symbols.push(symbol);
            }
          }
        }
      }
    });
    
    return symbols;
  }

  extractImports(tree: any): string[] {
    const imports: string[] = [];
    
    this.walkTree(tree.rootNode, (node) => {
      if (node.type === 'import_statement') {
        const source = node.childForFieldName('source');
        if (source && source.text) {
          // Remove quotes from import path
          const importPath = source.text.replace(/['"]/g, '');
          imports.push(importPath);
        }
      }
    });
    
    return imports;
  }

  extractExports(tree: any): string[] {
    const exports: string[] = [];
    
    this.walkTree(tree.rootNode, (node) => {
      if (node.type === 'export_statement') {
        const declaration = node.childForFieldName('declaration');
        if (declaration) {
          if (declaration.type === 'function_declaration' || declaration.type === 'class_declaration') {
            const name = declaration.childForFieldName('name')?.text;
            if (name) {
              exports.push(name);
            }
          } else if (declaration.type === 'variable_declaration') {
            const declarator = declaration.childForFieldName('declarator');
            if (declarator && declarator.type === 'variable_declarator') {
              const name = declarator.childForFieldName('name')?.text;
              if (name) {
                exports.push(name);
              }
            }
          }
        }
      } else if (node.type === 'export_default') {
        exports.push('default');
      }
    });
    
    return exports;
  }

  extractDependencies(tree: any): string[] {
    const dependencies: string[] = [];
    
    this.walkTree(tree.rootNode, (node) => {
      if (node.type === 'call_expression') {
        const callee = node.childForFieldName('function');
        if (callee && callee.type === 'identifier') {
          dependencies.push(callee.text);
        }
      } else if (node.type === 'member_expression') {
        const object = node.childForFieldName('object');
        if (object && object.type === 'identifier') {
          dependencies.push(object.text);
        }
      }
    });
    
    return [...new Set(dependencies)];
  }
}
