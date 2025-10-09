export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LoggerConfig {
  level: LogLevel;
  enableColors: boolean;
  enableTimestamp: boolean;
  enableModuleName: boolean;
}

export interface LogEntry {
  level: LogLevel;
  module: string;
  message: string;
  data?: any;
  timestamp: string;
}

class Logger {
  private config: LoggerConfig;
  private moduleName: string;

  constructor(moduleName: string, config?: Partial<LoggerConfig>) {
    this.moduleName = moduleName;
    this.config = {
      level: (process.env.LOG_LEVEL as LogLevel) || 'info',
      enableColors: process.env.LOG_COLORS !== 'false',
      enableTimestamp: process.env.LOG_TIMESTAMP !== 'false',
      enableModuleName: process.env.LOG_MODULE_NAME !== 'false',
      ...config
    };
  }

  private shouldLog(level: LogLevel): boolean {
    const levels: Record<LogLevel, number> = {
      debug: 0,
      info: 1,
      warn: 2,
      error: 3
    };
    return levels[level] >= levels[this.config.level];
  }

  private formatMessage(level: LogLevel, message: string, data?: any): string {
    const parts: string[] = [];
    
    // Add timestamp
    if (this.config.enableTimestamp) {
      const timestamp = new Date().toISOString();
      parts.push(`[${timestamp}]`);
    }
    
    // Add module name
    if (this.config.enableModuleName) {
      parts.push(`[${this.moduleName}]`);
    }
    
    // Add level with colors
    if (this.config.enableColors) {
      const colors = {
        debug: '\x1b[36m', // Cyan
        info: '\x1b[32m',  // Green
        warn: '\x1b[33m',  // Yellow
        error: '\x1b[31m'  // Red
      };
      const reset = '\x1b[0m';
      parts.push(`${colors[level]}[${level.toUpperCase()}]${reset}`);
    } else {
      parts.push(`[${level.toUpperCase()}]`);
    }
    
    // Add message
    parts.push(message);
    
    return parts.join(' ');
  }

  private log(level: LogLevel, message: string, data?: any): void {
    if (!this.shouldLog(level)) return;
    
    const formattedMessage = this.formatMessage(level, message, data);
    
    // Use appropriate console method
    switch (level) {
      case 'debug':
        console.debug(formattedMessage, data ? data : '');
        break;
      case 'info':
        console.info(formattedMessage, data ? data : '');
        break;
      case 'warn':
        console.warn(formattedMessage, data ? data : '');
        break;
      case 'error':
        console.error(formattedMessage, data ? data : '');
        break;
    }
  }

  debug(message: string, data?: any): void {
    this.log('debug', message, data);
  }

  info(message: string, data?: any): void {
    this.log('info', message, data);
  }

  warn(message: string, data?: any): void {
    this.log('warn', message, data);
  }

  error(message: string, data?: any): void {
    this.log('error', message, data);
  }

  // Utility methods for common patterns
  startOperation(operation: string, data?: any): void {
    this.info(`🚀 Starting ${operation}`, data);
  }

  completeOperation(operation: string, data?: any): void {
    this.info(`✅ Completed ${operation}`, data);
  }

  failOperation(operation: string, error: any): void {
    this.error(`❌ Failed ${operation}`, error);
  }

  progress(operation: string, current: number, total: number, data?: any): void {
    const percentage = Math.round((current / total) * 100);
    this.info(`📊 ${operation} progress: ${current}/${total} (${percentage}%)`, data);
  }

  // Method to create child logger with additional context
  child(additionalContext: string): Logger {
    return new Logger(`${this.moduleName}:${additionalContext}`, this.config);
  }
}

// Factory function to create logger instances
export function createLogger(moduleName: string, config?: Partial<LoggerConfig>): Logger {
  return new Logger(moduleName, config);
}

// Utility function to set global log level
export function setGlobalLogLevel(level: LogLevel): void {
  process.env.LOG_LEVEL = level;
}

// Utility function to enable/disable colors
export function setLogColors(enabled: boolean): void {
  process.env.LOG_COLORS = enabled.toString();
}

// Utility function to enable/disable timestamps
export function setLogTimestamps(enabled: boolean): void {
  process.env.LOG_TIMESTAMP = enabled.toString();
}

// Utility function to enable/disable module names
export function setLogModuleNames(enabled: boolean): void {
  process.env.LOG_MODULE_NAME = enabled.toString();
}
