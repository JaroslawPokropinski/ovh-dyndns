export const logger = {
    getMessage: (error: any) => error.message ?? error,
    log: (error: unknown) => console.log(logger.getMessage(error)),
    warn: (error: unknown) => console.warn(logger.getMessage(error)),
    error: (error: unknown) => console.error(logger.getMessage(error)),
}