import axios, { AxiosResponse } from 'axios';
import { 
  ScanRequest, 
  ScanResult, 
  FixRequest, 
  FixResult, 
  ApiResponse,
  DesignToken 
} from '../types';

// Configure axios base URL
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 300000, // 300 seconds
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor for logging
apiClient.interceptors.request.use(
  (config) => {
    console.log(`Making ${config.method?.toUpperCase()} request to ${config.url}`);
    return config;
  },
  (error) => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

// Add response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    console.error('Response error:', error);
    
    if (error.response?.status === 429) {
      throw new Error('Too many requests. Please wait a moment and try again.');
    } else if (error.response?.status >= 500) {
      throw new Error('Server error. Please try again later.');
    } else if (error.response?.status === 404) {
      throw new Error('API endpoint not found.');
    } else if (error.code === 'ECONNABORTED') {
      throw new Error('Request timeout. Please try again.');
    }
    
    throw error;
  }
);

export class ApiService {
  /**
   * Check API health and status
   */
  static async getHealth(): Promise<any> {
    try {
      const response: AxiosResponse<any> = await apiClient.get('/health');
      return response.data;
    } catch (error) {
      console.error('Health check failed:', error);
      throw error;
    }
  }

  /**
   * Get API status and capabilities
   */
  static async getStatus(): Promise<any> {
    try {
      const response: AxiosResponse<any> = await apiClient.get('/status');
      return response.data;
    } catch (error) {
      console.error('Status check failed:', error);
      throw error;
    }
  }

  /**
   * Scan files for issues
   */
  static async scanFiles(request: ScanRequest): Promise<ScanResult> {
    try {
      const response: AxiosResponse<ApiResponse<ScanResult>> = await apiClient.post('/scan', request);
      
      if (!response.data.success) {
        throw new Error(response.data.error || 'Scan failed');
      }
      
      return response.data.data!;
    } catch (error) {
      console.error('Scan failed:', error);
      throw error;
    }
  }

  /**
   * Get scan history
   */
  static async getScanHistory(): Promise<ScanResult[]> {
    try {
      const response: AxiosResponse<ApiResponse<ScanResult[]>> = await apiClient.get('/scan/history');
      
      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to get scan history');
      }
      
      return response.data.data || [];
    } catch (error) {
      console.error('Failed to get scan history:', error);
      throw error;
    }
  }

  /**
   * Generate fix suggestions for issues
   */
  static async generateFixes(request: FixRequest): Promise<FixResult> {
    try {
      const response: AxiosResponse<ApiResponse<FixResult>> = await apiClient.post('/fix/generate', request);
      
      if (!response.data.success) {
        throw new Error(response.data.error || 'Fix generation failed');
      }
      
      return response.data.data!;
    } catch (error) {
      console.error('Fix generation failed:', error);
      throw error;
    }
  }

  /**
   * Apply fixes to files
   */
  static async applyFixes(request: FixRequest): Promise<FixResult> {
    try {
      const response: AxiosResponse<ApiResponse<FixResult>> = await apiClient.post('/fix/apply', request);
      
      if (!response.data.success) {
        throw new Error(response.data.error || 'Fix application failed');
      }
      
      return response.data.data!;
    } catch (error) {
      console.error('Fix application failed:', error);
      throw error;
    }
  }

  /**
   * Preview fixes without applying them
   */
  static async previewFixes(request: FixRequest): Promise<FixResult> {
    try {
      const response: AxiosResponse<ApiResponse<FixResult>> = await apiClient.post('/fix/preview', request);
      
      if (!response.data.success) {
        throw new Error(response.data.error || 'Fix preview failed');
      }
      
      return response.data.data!;
    } catch (error) {
      console.error('Fix preview failed:', error);
      throw error;
    }
  }

  /**
   * Get design tokens
   */
  static async getDesignTokens(): Promise<DesignToken[]> {
    try {
      const response: AxiosResponse<ApiResponse<DesignToken[]>> = await apiClient.get('/tokens');
      
      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to get design tokens');
      }
      
      return response.data.data || [];
    } catch (error) {
      console.error('Failed to get design tokens:', error);
      throw error;
    }
  }

  /**
   * Validate design tokens usage
   */
  static async validateTokens(files: string[]): Promise<any> {
    try {
      const response: AxiosResponse<ApiResponse<any>> = await apiClient.post('/tokens/validate', { files });
      
      if (!response.data.success) {
        throw new Error(response.data.error || 'Token validation failed');
      }
      
      return response.data.data;
    } catch (error) {
      console.error('Token validation failed:', error);
      throw error;
    }
  }

  /**
   * Upload files for scanning
   */
  static async uploadFiles(files: File[]): Promise<any> {
    try {
      const formData = new FormData();
      
      files.forEach((file, index) => {
        formData.append(`file${index}`, file);
      });
      
      const response: AxiosResponse<ApiResponse<any>> = await apiClient.post('/scan/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 60000, // 1 minute for file uploads
      });
      
      if (!response.data.success) {
        throw new Error(response.data.error || 'File upload failed');
      }
      
      return response.data.data;
    } catch (error) {
      console.error('File upload failed:', error);
      throw error;
    }
  }
}

export default ApiService;