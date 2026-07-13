// Lightweight application logger supporting environmental levels

class Logger {
  #getTimestamp() {
    return new Date().toISOString();
  }

  #log(level, message, ...meta) {
    const isProduction = process.env.NODE_ENV === 'production';
    if (isProduction && level === 'debug') return;

    const formattedMessage = `[${this.#getTimestamp()}] [${level.toUpperCase()}]: ${message}`;
    if (level === 'error') {
      console.error(formattedMessage, ...meta);
    } else if (level === 'warn') {
      console.warn(formattedMessage, ...meta);
    } else {
      console.log(formattedMessage, ...meta);
    }
  }

  info(message, ...meta) {
    this.#log('info', message, ...meta);
  }

  warn(message, ...meta) {
    this.#log('warn', message, ...meta);
  }

  error(message, ...meta) {
    this.#log('error', message, ...meta);
  }

  debug(message, ...meta) {
    this.#log('debug', message, ...meta);
  }
}

export const logger = new Logger();
