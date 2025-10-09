import fs from 'fs';
import { discoverCodeFiles, detectLanguage } from './src/lib/semantic/file-discovery/index.js';
import { initializeTreeSitter, parseWithTreeSitter } from './src/lib/semantic/parsers/index.js';
import { ExtractorFactory } from './src/lib/semantic/extractors/index.js';

async function debugIndexing() {
  console.log('🔍 Starting debug indexing...');
  
  // Step 1: Discover files
  const projectPath = process.cwd();
  console.log('📁 Project path:', projectPath);
  
  const files = await discoverCodeFiles(projectPath);
  console.log('📄 Found files:', files.length);
  files.slice(0, 5).forEach(f => console.log('  -', f));
  
  if (files.length === 0) {
    console.log('❌ No files found!');
    return;
  }
  
  // Step 2: Test file processing
  const testFile = files[0];
  console.log('🧪 Testing file:', testFile);
  const content = fs.readFileSync(testFile, 'utf-8');
  console.log('📝 File content length:', content.length);
  
  // Step 3: Detect language
  const language = detectLanguage(content, testFile);
  console.log('🌐 Detected language:', language);
  
  // Step 4: Initialize Tree-sitter
  try {
    await initializeTreeSitter();
    console.log('✅ Tree-sitter initialized');
  } catch (error) {
    console.log('❌ Tree-sitter init failed:', error.message);
    return;
  }
  
  // Step 5: Parse with Tree-sitter
  const ast = parseWithTreeSitter(content, language);
  console.log('🌳 AST parsed:', !!ast);
  if (ast) {
    console.log('🌳 Root node type:', ast.rootNode.type);
    console.log('🌳 Children count:', ast.rootNode.children.length);
  }
  
  // Step 6: Extract symbols
  if (ast) {
    const extractor = ExtractorFactory.getExtractor(language);
    console.log('🔧 Using extractor:', extractor.constructor.name);
    
    const symbols = extractor.extractSymbols(content, testFile, testFile, ast, content.split('\n'));
    console.log('🎯 Extracted symbols:', symbols.length);
    symbols.forEach(s => console.log('  -', s.name, s.type));
  }
}

debugIndexing().catch(console.error);
