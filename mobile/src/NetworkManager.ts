import { OTAConfig, UpdateInfo, OTAError } from './types';
import { OTAError as OTAErrorClass } from './OTAError';

export class NetworkManager {
  private config: OTAConfig;

  constructor(config: OTAConfig) {
    this.config = config;
  }

  async checkForUpdate(): Promise<UpdateInfo> {
    try {
      const response = await this.makeRequest(this.config.updateUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-App-Version': this.config.currentVersion,
          ...this.config.headers,
        },
      });

      if (!response.ok) {
        throw OTAErrorClass.networkError(
          `Failed to check for updates: ${response.status} ${response.statusText}`,
          { status: response.status, statusText: response.statusText }
        );
      }

      const updateInfo: UpdateInfo = await response.json();

      // Validate response structure
      if (typeof updateInfo.available !== 'boolean') {
        throw OTAErrorClass.networkError('Invalid update response: missing available field');
      }

      if (updateInfo.available && !updateInfo.downloadUrl) {
        throw OTAErrorClass.networkError('Invalid update response: missing downloadUrl for available update');
      }

      return updateInfo;
    } catch (error) {
      if (error instanceof OTAErrorClass) {
        throw error;
      }
      throw OTAErrorClass.networkError('Failed to check for updates', error);
    }
  }

  async downloadBundle(downloadUrl: string, onProgress?: (progress: any) => void): Promise<string> {
    try {
      const response = await this.makeRequest(downloadUrl, {
        method: 'GET',
        headers: this.config.headers,
      });

      if (!response.ok) {
        throw OTAErrorClass.downloadError(
          `Failed to download bundle: ${response.status} ${response.statusText}`,
          { status: response.status, statusText: response.statusText }
        );
      }

      const contentLength = response.headers.get('content-length');
      const totalBytes = contentLength ? parseInt(contentLength, 10) : 0;

      if (!response.body) {
        throw OTAErrorClass.downloadError('Response body is null');
      }

      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let bytesRead = 0;

      try {
        while (true) {
          const { done, value } = await reader.read();
          
          if (done) break;
          
          chunks.push(value);
          bytesRead += value.length;

          if (onProgress && totalBytes > 0) {
            onProgress({
              bytesWritten: bytesRead,
              totalBytes,
              percentage: Math.round((bytesRead / totalBytes) * 100),
            });
          }
        }
      } finally {
        reader.releaseLock();
      }

      // Combine all chunks into a single Uint8Array
      const totalLength = chunks.reduce((acc, chunk) => acc + chunk.length, 0);
      const result = new Uint8Array(totalLength);
      let offset = 0;
      
      for (const chunk of chunks) {
        result.set(chunk, offset);
        offset += chunk.length;
      }

      return this.arrayBufferToBase64(result);
    } catch (error) {
      if (error instanceof OTAErrorClass) {
        throw error;
      }
      throw OTAErrorClass.downloadError('Failed to download bundle', error);
    }
  }

  private async makeRequest(url: string, options: RequestInit): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        throw OTAErrorClass.networkError('Request timeout');
      }
      throw error;
    }
  }

  private arrayBufferToBase64(buffer: Uint8Array): string {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;
    
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    
    return btoa(binary);
  }
}
