/**
 * Unified Logger
 *
 * Centralized logging system for the engine.
 * Supports different levels and can be redirected to the on-screen console.
 */

export enum LogLevel {
    DEBUG = 0,
    INFO = 1,
    WARN = 2,
    ERROR = 3,
}

export type LogConsumer = (msg: string, level: LogLevel) => void;

class Logger {
    private level: LogLevel = LogLevel.INFO;
    private consumers: Set<LogConsumer> = new Set();

    public setLevel(level: LogLevel): void {
        this.level = level;
    }

    public subscribe(consumer: LogConsumer): void {
        this.consumers.add(consumer);
    }

    public debug(msg: string): void {
        this.log(msg, LogLevel.DEBUG);
    }

    public info(msg: string): void {
        this.log(msg, LogLevel.INFO);
    }

    public warn(msg: string): void {
        this.log(msg, LogLevel.WARN);
    }

    public error(msg: string): void {
        this.log(msg, LogLevel.ERROR);
    }

    private log(msg: string, level: LogLevel): void {
        if (level < this.level) return;

        const prefix = `[${LogLevel[level]}]`;
        const formatted = `${prefix} ${msg}`;

        // Always log to browser console
        if (level === LogLevel.ERROR) console.error(formatted);
        else if (level === LogLevel.WARN) console.warn(formatted);
        else console.log(formatted);

        // Notify subscribers (e.g. on-screen console)
        this.consumers.forEach(c => c(formatted, level));
    }
}

export const L = new Logger();
