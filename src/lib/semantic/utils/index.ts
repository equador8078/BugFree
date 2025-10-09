import { createHash } from "crypto";

export function generateSymbolId(filePath: string, symbolName: string): string {
  return createHash('md5').update(`${filePath}:${symbolName}`).digest('hex').substring(0, 12);
}

export function generateFileId(relativePath: string): string {
  return createHash('md5').update(relativePath).digest('hex').substring(0, 8);
}

export function safeExtractSignature(content: string, node: any): string {
  if (node?.start != null && node?.end != null && node.start < node.end) {
    return content.slice(node.start, node.end);
  }
  return "";
}

export function extractJSDoc(lines: string[], lineNumber: number): string {
  const docLines: string[] = [];
  let currentLine = lineNumber - 2;
  
  while (currentLine >= 0) {
    const line = lines[currentLine].trim();
    if (line.startsWith('/**') || line.startsWith('*')) {
      docLines.unshift(line);
    } else if (line.startsWith('//')) {
      docLines.unshift(line);
    } else {
      break;
    }
    currentLine--;
  }
  
  return docLines.join('\n');
}

export function extractContext(lines: string[], lineIndex: number, contextLines: number): string {
  const start = Math.max(0, lineIndex - contextLines);
  const end = Math.min(lines.length, lineIndex + contextLines + 1);
  return lines.slice(start, end).join('\n');
}

export function extractNodeName(node: any): string | null {
  // Try common field names for identifiers
  const nameFields = ['name', 'identifier', 'declarator', 'value'];
  
  for (const field of nameFields) {
    const child = node.childForFieldName(field);
    if (child && child.text) {
      return child.text;
    }
  }
  
  // Try to find identifier in children
  for (const child of node.children) {
    if (child.type === 'identifier' || child.type === 'type_identifier') {
      return child.text;
    }
  }
  
  return null;
}

export function mapNodeTypeToSymbolType(nodeType: string): 'function' | 'class' | 'interface' | 'variable' | 'import' | 'export' | 'route' | 'middleware' {
  if (nodeType.includes('function') || nodeType.includes('method')) return 'function';
  if (nodeType.includes('class') || nodeType.includes('struct')) return 'class';
  if (nodeType.includes('interface') || nodeType.includes('trait')) return 'interface';
  if (nodeType.includes('import')) return 'import';
  if (nodeType.includes('export')) return 'export';
  if (nodeType.includes('route')) return 'route';
  if (nodeType.includes('middleware')) return 'middleware';
  if (nodeType.includes('type') || nodeType.includes('enum')) return 'variable'; // Map type/enum to variable as fallback
  return 'variable';
}
