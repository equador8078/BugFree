import { promises as fs } from "fs";
import path from "path";

// @ts-ignore - lang-detector doesn't have types
import detectLang from "lang-detector";

export interface FileDiscoveryConfig {
  extensions: string[];
  skipDirs: string[];
}

export const DEFAULT_CONFIG: FileDiscoveryConfig = {
  extensions: [
    // Web technologies
    '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs',
    // Python
    '.py', '.pyi', '.pyw',
    // Java
    '.java',
    // C#
    '.cs',
    // C/C++
    '.c', '.cpp', '.cc', '.cxx', '.h', '.hpp',
    // Go
    '.go',
    // Rust
    '.rs',
    // PHP
    '.php', '.phtml',
    // Ruby
    '.rb',
    // Swift
    '.swift',
    // Kotlin
    '.kt', '.kts',
    // Scala
    '.scala',
    // R
    '.r',
    // Shell scripts
    '.sh', '.bash', '.zsh', '.fish', '.ps1',
    // Configuration files
    '.json', '.yaml', '.yml', '.toml', '.ini', '.cfg', '.conf',
    // Markup
    '.html', '.htm', '.xml', '.svg',
    // Styles
    '.css', '.scss', '.sass', '.less',
    // Documentation
    '.md', '.rst', '.txt',
    // SQL
    '.sql',
    // Docker
    'Dockerfile', '.dockerfile',
    // Other
    '.vue', '.svelte', '.astro'
  ],
  skipDirs: [
    'node_modules', '.git', '.next', 'dist', 'build', 
    'coverage', '.vscode', '.idea', 'logs'
  ]
};

export async function discoverCodeFiles(
  projectPath: string, 
  config: FileDiscoveryConfig = DEFAULT_CONFIG
): Promise<string[]> {
  const files: string[] = [];
  
  const scanDir = async (dir: string) => {
    try {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        
        if (entry.isDirectory()) {
          if (!shouldSkipDirectory(entry.name, config.skipDirs)) {
            await scanDir(fullPath);
          }
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name).toLowerCase();
          const fileName = entry.name.toLowerCase();
          
          if (config.extensions.includes(ext) || config.extensions.includes(fileName)) {
            files.push(fullPath);
          }
        }
      }
    } catch (error) {
      // Skip directories that can't be read
    }
  };

  await scanDir(projectPath);
  return files;
}

export function shouldSkipDirectory(dirName: string, skipDirs: string[] = DEFAULT_CONFIG.skipDirs): boolean {
  return skipDirs.includes(dirName);
}

export function detectLanguage(content: string, filePath: string): string {
  // First try file extension detection (more reliable for our use case)
  const ext = path.extname(filePath).toLowerCase();
  const fileName = path.basename(filePath).toLowerCase();
  
  // Check for TypeScript files first (most common in this project)
  if (ext === '.ts' || ext === '.tsx') {
    return 'typescript';
  }
  
  // Check for JavaScript files
  if (ext === '.js' || ext === '.jsx' || ext === '.mjs' || ext === '.cjs') {
    return 'javascript';
  }
  
  // Try lang-detector as fallback
  try {
    const detected = detectLang(content);
    if (detected && detected !== 'unknown') {
      return detected;
    }
  } catch (error) {
    // Fallback to file extension
  }
  
  const languageMap: Record<string, string> = {
    '.ts': 'typescript',
    '.tsx': 'typescript',
    '.js': 'javascript',
    '.jsx': 'javascript',
    '.mjs': 'javascript',
    '.cjs': 'javascript',
    '.py': 'python',
    '.java': 'java',
    '.cs': 'csharp',
    '.c': 'c',
    '.cpp': 'cpp',
    '.cc': 'cpp',
    '.cxx': 'cpp',
    '.h': 'c',
    '.hpp': 'cpp',
    '.go': 'go',
    '.rs': 'rust',
    '.php': 'php',
    '.rb': 'ruby',
    '.swift': 'swift',
    '.kt': 'kotlin',
    '.kts': 'kotlin',
    '.scala': 'scala',
    '.r': 'r',
    '.sh': 'bash',
    '.bash': 'bash',
    '.zsh': 'zsh',
    '.fish': 'fish',
    '.ps1': 'powershell',
    '.json': 'json',
    '.yaml': 'yaml',
    '.yml': 'yaml',
    '.toml': 'toml',
    '.ini': 'ini',
    '.cfg': 'ini',
    '.conf': 'ini',
    '.html': 'html',
    '.htm': 'html',
    '.xml': 'xml',
    '.svg': 'xml',
    '.css': 'css',
    '.scss': 'scss',
    '.sass': 'sass',
    '.less': 'less',
    '.md': 'markdown',
    '.rst': 'rst',
    '.txt': 'text',
    '.sql': 'sql',
    '.vue': 'vue',
    '.svelte': 'svelte',
    '.astro': 'astro'
  };
  
  if (fileName === 'dockerfile' || fileName === '.dockerfile') {
    return 'dockerfile';
  }
  
  return languageMap[ext] || 'unknown';
}
