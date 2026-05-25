/**
 * Logger — Unified logging with dev/prod toggling
 */

enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

let _level = LogLevel.WARN

// During development in WeChat DevTools, __DEV__ is true
if (typeof __DEV__ !== 'undefined' && __DEV__) {
  _level = LogLevel.DEBUG
}

class Logger {
  private module: string

  constructor(module: string) {
    this.module = module
  }

  debug(...args: unknown[]): void {
    if (_level <= LogLevel.DEBUG) this._log('log', args)
  }

  info(...args: unknown[]): void {
    if (_level <= LogLevel.INFO) this._log('info', args)
  }

  warn(...args: unknown[]): void {
    if (_level <= LogLevel.WARN) this._log('warn', args)
  }

  error(...args: unknown[]): void {
    if (_level <= LogLevel.ERROR) this._log('error', args)
  }

  private _log(method: 'log' | 'info' | 'warn' | 'error', args: unknown[]): void {
    const now = new Date()
    const ts = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`
    ;(console as Record<string, (...a: unknown[]) => void>)[method](`[${ts}][${this.module}]`, ...args)
  }
}

export function createLogger(module: string): Logger {
  return new Logger(module)
}

export default Logger
