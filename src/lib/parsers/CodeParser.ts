import { promises as fs } from "fs";
import path from "path";
import type { ProjectStructure, Framework, RouteFile } from "@/lib/types";

export class EnhancedCodeParser {
  async parseProjectStructure(projectPath: string): Promise<ProjectStructure> {
    const [frameworkFiles, routeFiles, configFiles] = await Promise.all([
      this.scanForFrameworkIndicators(projectPath),
      this.scanForRouteFiles(projectPath),
      this.scanForConfigFiles(projectPath),
    ]);

    const framework = this.detectFramework(frameworkFiles, configFiles);
    const routes = this.analyzeRouteFiles(framework, routeFiles, projectPath);

    return {
      rootPath: projectPath,
      framework,
      routeFiles: routes,
      metadata: {
        packageManager: await this.detectPackageManager(projectPath),
        hasTypescript: frameworkFiles.some((f) => f.endsWith(".ts") || f.endsWith(".tsx")),
        frameworkVersion: await this.detectFrameworkVersion(projectPath, framework),
      },
    };
  }


  private async scanForFrameworkIndicators(projectPath: string): Promise<string[]> {
    // Fallback to file system scanning due to ripgrep issues on Windows
    return this.scanFilesForFrameworkIndicators(projectPath);
  }

  private async scanFilesForFrameworkIndicators(projectPath: string): Promise<string[]> {
    const files: string[] = [];
    const patterns = [
      "next/router", "next/navigation", "useRouter",
      "express", "@express", "Express",
      "vue-router", "VueRouter", "createRouter",
      "react-router", "ReactRouter", "BrowserRouter",
      "nuxt", "definePageMeta", "useNuxtApp",
      "sveltekit", "@sveltejs/kit", "load",
      "angular/router", "@angular/router", "RouterModule",
      "remix", "@remix-run", "LoaderFunction",
      "gatsby", "createPage", "gatsby-node",
      "fastify", "@fastify", "FastifyInstance",
      "koa", "@koa", "KoaRouter",
      "hono", "Hono", "app.get", "app.post"
    ];

    try {
      const allFiles = await this.getAllFiles(projectPath, ['.js', '.jsx', '.ts', '.tsx', '.json']);
      
      for (const file of allFiles) {
        if (this.shouldSkipFile(file)) continue;
        
        try {
          const content = await fs.readFile(file, 'utf-8');
          const hasPattern = patterns.some(pattern => 
            content.includes(pattern) || 
            content.includes(pattern.toLowerCase()) ||
            content.includes(pattern.toUpperCase())
          );
          
          if (hasPattern) {
            files.push(file);
          }
        } catch (error) {
          // Skip files that can't be read
          continue;
        }
      }
    } catch (error) {
      console.warn('Error scanning for framework indicators:', error);
    }

    return files;
  }

  private shouldSkipFile(filePath: string): boolean {
    const skipPatterns = [
      'node_modules',
      '.next',
      'dist',
      'build',
      '.git',
      'coverage',
      'debug-ripgrep'
    ];
    
    return skipPatterns.some(pattern => filePath.includes(pattern));
  }

  private async getAllFiles(dir: string, extensions: string[]): Promise<string[]> {
    const files: string[] = [];
    
    try {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        
        if (entry.isDirectory()) {
          if (!this.shouldSkipFile(fullPath)) {
            files.push(...await this.getAllFiles(fullPath, extensions));
          }
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name);
          if (extensions.includes(ext)) {
            files.push(fullPath);
          }
        }
      }
    } catch (error) {
      // Skip directories that can't be read
    }
    
    return files;
  }

  private async scanForRouteFiles(projectPath: string): Promise<string[]> {
    // Fallback to file system scanning due to ripgrep issues on Windows
    return this.scanFilesForRouteFiles(projectPath);
  }

  private async scanFilesForRouteFiles(projectPath: string): Promise<string[]> {
    const files: string[] = [];
    const routePatterns = [
      'app/', 'pages/', 'src/app/', 'src/pages/', 'routes/', 'controllers/', 'api/'
    ];
    const routeFileNames = [
      'route.js', 'route.ts', 'page.js', 'page.ts', 'layout.js', 'layout.ts',
      'loading.js', 'loading.ts', 'error.js', 'error.ts', 'router.js', 'router.ts',
      'routes.js', 'routes.ts'
    ];

    try {
      const allFiles = await this.getAllFiles(projectPath, ['.js', '.jsx', '.ts', '.tsx', '.json']);
      
      for (const file of allFiles) {
        if (this.shouldSkipFile(file)) continue;
        
        const relativePath = path.relative(projectPath, file);
        const fileName = path.basename(file);
        
        // Check if file is in a route directory
        const isInRouteDir = routePatterns.some(pattern => relativePath.includes(pattern));
        
        // Check if file has a route-like name
        const isRouteFile = routeFileNames.some(name => fileName.toLowerCase() === name.toLowerCase());
        
        // Check if file is in an api directory
        const isApiFile = relativePath.includes('/api/') || relativePath.includes('\\api\\');
        
        if (isInRouteDir || isRouteFile || isApiFile) {
          files.push(file);
        }
      }
    } catch (error) {
      console.warn('Error scanning for route files:', error);
    }

    return files;
  }

  private async scanForConfigFiles(projectPath: string): Promise<string[]> {
    // Use file system scanning instead of ripgrep
    return this.scanFilesForConfigFiles(projectPath);
  }

  private async scanFilesForConfigFiles(projectPath: string): Promise<string[]> {
    const files: string[] = [];
    const configFileNames = [
      'package.json',
      'tsconfig.json',
      'jsconfig.json',
      'angular.json'
    ];
    const configPatterns = [
      'next.config',
      'vue.config',
      'nuxt.config',
      'svelte.config',
      'remix.config',
      'gatsby-config',
      'vite.config',
      'webpack.config'
    ];

    try {
      const allFiles = await this.getAllFiles(projectPath, ['.json', '.js', '.ts']);
      
      for (const file of allFiles) {
        if (this.shouldSkipFile(file)) continue;
        
        const fileName = path.basename(file);
        const fileNameWithoutExt = path.basename(file, path.extname(file));
        
        // Check for exact config file names
        if (configFileNames.includes(fileName)) {
          files.push(file);
        }
        
        // Check for config file patterns
        if (configPatterns.some(pattern => fileNameWithoutExt.startsWith(pattern))) {
          files.push(file);
        }
      }
    } catch (error) {
      console.warn('Error scanning for config files:', error);
    }

    return files;
  }

  private detectFramework(files: string[], configFiles: string[]): Framework {
    const filePaths = files.map((f) => f.toLowerCase());
    const hasNextAppDir = filePaths.some((f) => f.includes("/app/") && (f.includes("/page.") || f.includes("/layout.")));
    const hasNextPages = filePaths.some((f) => f.includes("/pages/") && f.includes("/api/"));
    const hasNextConfig = configFiles.some((f) => f.toLowerCase().includes("next.config"));
    const hasNextImports = filePaths.some((f) => f.includes("next/router") || f.includes("next/navigation"));
    if (hasNextAppDir || hasNextPages || hasNextConfig || hasNextImports) return "nextjs";

    const hasExpress = filePaths.some((f) => f.includes("express") || f.includes("app.get") || f.includes("router."));
    const hasExpressRouter = filePaths.some((f) => f.includes("express") && f.includes("router"));
    if (hasExpress || hasExpressRouter) return "express";

    const hasNuxt = filePaths.some((f) => f.includes("nuxt.config")) || filePaths.some((f) => f.includes("definepagemeta"));
    const hasVueRouter = filePaths.some((f) => f.includes("vue-router") || f.includes("router.js"));
    if (hasNuxt) return "nuxt";
    if (hasVueRouter) return "vue";

    const hasSvelteKit = filePaths.some((f) => f.includes("svelte.config")) || filePaths.some((f) => f.includes("+page.") || f.includes("+layout."));
    if (hasSvelteKit) return "sveltekit";

    const hasRemix = filePaths.some((f) => f.includes("remix.config")) || filePaths.some((f) => f.includes("@remix-run") || f.includes("loaderfunction"));
    if (hasRemix) return "remix";

    const hasAngular = filePaths.some((f) => f.includes("angular.json")) || filePaths.some((f) => f.includes("@angular/router"));
    if (hasAngular) return "angular";

    return "unknown";
  }

  private analyzeRouteFiles(framework: Framework, files: string[], rootPath: string): RouteFile[] {
    return files.map((file) => {
      const relativePath = path.relative(rootPath, file);
      return {
        absolutePath: file,
        relativePath,
        type: this.determineRouteType(framework, file),
        methods: this.extractHttpMethodsFromPath(file),
        isDynamic: this.isDynamicRoute(file),
        framework,
      };
    });
  }

  private determineRouteType(framework: Framework, filePath: string): string {
    const filename = path.basename(filePath).toLowerCase();
    switch (framework) {
      case "nextjs":
        if (filename === "route.js" || filename === "route.ts") return "api-route";
        if (filename === "page.js" || filename === "page.ts") return "page";
        if (filename === "layout.js" || filename === "layout.ts") return "layout";
        if (filename === "loading.js" || filename === "loading.ts") return "loading";
        if (filePath.includes("/api/")) return "api";
        return "page";
      case "express":
        if (filename.includes("router")) return "router";
        if (filename === "app.js" || filename === "app.ts") return "main";
        if (filename === "index.js" || filename === "index.ts") return "index";
        return "route";
      default:
        if (filePath.includes("/api/")) return "api";
        if (filename.includes("route")) return "route";
        return "unknown";
    }
  }

  private extractHttpMethodsFromPath(filePath: string): string[] {
    const methods: string[] = [];
    const filename = filePath.toLowerCase();
    if (filename.includes("get") || filename.includes("find")) methods.push("GET");
    if (filename.includes("post") || filename.includes("create")) methods.push("POST");
    if (filename.includes("put") || filename.includes("update")) methods.push("PUT");
    if (filename.includes("delete") || filename.includes("remove")) methods.push("DELETE");
    if (filename.includes("patch")) methods.push("PATCH");
    return methods.length > 0 ? methods : ["GET"];
  }

  private isDynamicRoute(filePath: string): boolean {
    return /\[[^\]]+\]/.test(filePath) || /:[\w]+/.test(filePath) || /\$[\w]+/.test(filePath);
  }

  private async detectPackageManager(projectPath: string): Promise<string> {
    try {
      if (await this.fileExists(path.join(projectPath, "yarn.lock"))) return "yarn";
      if (await this.fileExists(path.join(projectPath, "pnpm-lock.yaml"))) return "pnpm";
      if (await this.fileExists(path.join(projectPath, "package-lock.json"))) return "npm";
      return "unknown";
    } catch {
      return "unknown";
    }
  }

  private async detectFrameworkVersion(projectPath: string, framework: Framework): Promise<string> {
    try {
      const packageJsonPath = path.join(projectPath, "package.json");
      const packageJson = JSON.parse(await fs.readFile(packageJsonPath, "utf-8"));
      const deps = { ...packageJson.dependencies, ...packageJson.devDependencies };
      switch (framework) {
        case "nextjs":
          return deps.next || "unknown";
        case "express":
          return deps.express || "unknown";
        case "vue":
          return deps.vue || "unknown";
        case "nuxt":
          return deps.nuxt || "unknown";
        case "sveltekit":
          return deps["@sveltejs/kit"] || "unknown";
        case "remix":
          return deps["@remix-run/react"] || "unknown";
        case "angular":
          return deps["@angular/core"] || "unknown";
        default:
          return "unknown";
      }
    } catch {
      return "unknown";
    }
  }

  private async fileExists(p: string): Promise<boolean> {
    try {
      await fs.access(p);
      return true;
    } catch {
      return false;
    }
  }
}

export default EnhancedCodeParser;


