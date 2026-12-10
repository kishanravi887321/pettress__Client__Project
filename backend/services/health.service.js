import { appCache } from '../utils/memoryCache.js';

export function getHealthStatus() {
  return {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    cache: appCache.getStats(),
  };
}
