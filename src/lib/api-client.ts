/**
 * API Client with Caching and Timeout Support
 *
 * Features:
 * - Request timeout with AbortController
 * - In-memory response caching with TTL
 * - Automatic retry with exponential backoff
 * - Request deduplication
 * - Error handling and logging
 */

import { logger } from '@/lib/logger';

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  expiresAt: number;
}

interface FetchOptions extends RequestInit {
  timeout?: number;
  cacheTTL?: number; // Cache Time-To-Live in milliseconds
  skipCache?: boolean;
  retries?: number;
  retryDelay?: number;
}

interface ApiClientConfig {
  baseURL?: string;
  defaultTimeout?: number;
  defaultCacheTTL?: number;
  defaultRetries?: number;
}

class ApiClient {
  private cache: Map<string, CacheEntry<any>> = new Map();
  private pendingRequests: Map<string, Promise<any>> = new Map();
  private config: ApiClientConfig;

  constructor(config: ApiClientConfig = {}) {
    this.config = {
      baseURL: '',
      defaultTimeout: 30000, // 30 seconds
      defaultCacheTTL: 5 * 60 * 1000, // 5 minutes
      defaultRetries: 2,
      ...config,
    };

    // Clean up expired cache entries every 5 minutes
    if (typeof window !== 'undefined') {
      setInterval(() => this.cleanupCache(), 5 * 60 * 1000);
    }
  }

  /**
   * Remove expired cache entries
   */
  private cleanupCache(): void {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (entry.expiresAt < now) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Generate cache key from URL and options
   */
  private getCacheKey(url: string, options?: FetchOptions): string {
    const method = options?.method || 'GET';
    const body = options?.body ? JSON.stringify(options.body) : '';
    return `${method}:${url}:${body}`;
  }

  /**
   * Check if cached data is still valid
   */
  private isCacheValid<T>(entry: CacheEntry<T>): boolean {
    return entry.expiresAt > Date.now();
  }

  /**
   * Fetch with timeout using AbortController
   */
  private async fetchWithTimeout(
    url: string,
    options: FetchOptions = {}
  ): Promise<Response> {
    const timeout = options.timeout || this.config.defaultTimeout!;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      return response;
    } catch (error: any) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        throw new Error(`Request timeout after ${timeout}ms`);
      }
      throw error;
    }
  }

  /**
   * Retry logic with exponential backoff
   */
  private async fetchWithRetry(
    url: string,
    options: FetchOptions = {}
  ): Promise<Response> {
    const retries = options.retries ?? this.config.defaultRetries!;
    const retryDelay = options.retryDelay || 1000;

    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const response = await this.fetchWithTimeout(url, options);

        // Don't retry on successful responses or client errors (4xx)
        if (response.ok || (response.status >= 400 && response.status < 500)) {
          return response;
        }

        // Server error (5xx) - retry
        lastError = new Error(`Server error: ${response.status}`);
      } catch (error: any) {
        lastError = error;

        // Don't retry on timeout or abort
        if (error.message?.includes('timeout') || error.name === 'AbortError') {
          throw error;
        }
      }

      // Wait before retrying (exponential backoff)
      if (attempt < retries) {
        const delay = retryDelay * Math.pow(2, attempt);
        logger.warn(`Request failed, retrying in ${delay}ms (attempt ${attempt + 1}/${retries})`, {
          url,
          attempt: attempt + 1,
          maxRetries: retries,
        });
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    throw lastError || new Error('Request failed after retries');
  }

  /**
   * Main fetch method with caching, timeout, and retry support
   */
  async fetch<T = any>(
    url: string,
    options: FetchOptions = {}
  ): Promise<T> {
    const fullURL = url.startsWith('http') ? url : `${this.config.baseURL}${url}`;
    const cacheKey = this.getCacheKey(fullURL, options);
    const method = options.method || 'GET';
    const cacheTTL = options.cacheTTL ?? this.config.defaultCacheTTL!;

    // Only cache GET requests by default
    const shouldCache = !options.skipCache && method === 'GET' && cacheTTL > 0;

    // Check cache
    if (shouldCache) {
      const cachedEntry = this.cache.get(cacheKey);
      if (cachedEntry && this.isCacheValid(cachedEntry)) {
        logger.debug('Cache hit', { url: fullURL });
        return cachedEntry.data;
      }
    }

    // Request deduplication - if same request is already pending, wait for it
    if (this.pendingRequests.has(cacheKey)) {
      logger.debug('Request deduplication', { url: fullURL });
      return this.pendingRequests.get(cacheKey)!;
    }

    // Create the request promise
    const requestPromise = (async () => {
      try {
        logger.debug('API request', {
          method,
          url: fullURL,
          timeout: options.timeout || this.config.defaultTimeout,
        });

        const response = await this.fetchWithRetry(fullURL, options);

        if (!response.ok) {
          const errorText = await response.text().catch(() => 'Unknown error');
          throw new Error(`API error ${response.status}: ${errorText}`);
        }

        const contentType = response.headers.get('content-type');
        let data: T;

        if (contentType?.includes('application/json')) {
          data = await response.json();
        } else {
          data = await response.text() as any;
        }

        // Cache the response
        if (shouldCache) {
          this.cache.set(cacheKey, {
            data,
            timestamp: Date.now(),
            expiresAt: Date.now() + cacheTTL,
          });
          logger.debug('Response cached', { url: fullURL, ttl: cacheTTL });
        }

        return data;
      } catch (error: any) {
        logger.error({ error: error.message || error, stack: error.stack }, 'API request failed', {
          method,
          url: fullURL,
        });
        throw error;
      } finally {
        // Clean up pending request
        this.pendingRequests.delete(cacheKey);
      }
    })();

    // Store pending request
    this.pendingRequests.set(cacheKey, requestPromise);

    return requestPromise;
  }

  /**
   * GET request
   */
  async get<T = any>(url: string, options?: Omit<FetchOptions, 'method' | 'body'>): Promise<T> {
    return this.fetch<T>(url, { ...options, method: 'GET' });
  }

  /**
   * POST request
   */
  async post<T = any>(
    url: string,
    body?: any,
    options?: Omit<FetchOptions, 'method' | 'body'>
  ): Promise<T> {
    return this.fetch<T>(url, {
      ...options,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  /**
   * PUT request
   */
  async put<T = any>(
    url: string,
    body?: any,
    options?: Omit<FetchOptions, 'method' | 'body'>
  ): Promise<T> {
    return this.fetch<T>(url, {
      ...options,
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  /**
   * PATCH request
   */
  async patch<T = any>(
    url: string,
    body?: any,
    options?: Omit<FetchOptions, 'method' | 'body'>
  ): Promise<T> {
    return this.fetch<T>(url, {
      ...options,
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  /**
   * DELETE request
   */
  async delete<T = any>(url: string, options?: Omit<FetchOptions, 'method' | 'body'>): Promise<T> {
    return this.fetch<T>(url, { ...options, method: 'DELETE' });
  }

  /**
   * Clear cache (all or specific entry)
   */
  clearCache(url?: string): void {
    if (url) {
      const cacheKey = this.getCacheKey(url);
      this.cache.delete(cacheKey);
      logger.debug('Cache cleared for URL', { url });
    } else {
      this.cache.clear();
      logger.debug('All cache cleared');
    }
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
    };
  }
}

// Default instance
export const apiClient = new ApiClient();

// Export class for custom instances
export { ApiClient };
export type { FetchOptions, ApiClientConfig };
