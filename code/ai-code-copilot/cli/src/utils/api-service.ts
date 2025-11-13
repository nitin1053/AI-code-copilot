import axios, { AxiosInstance } from 'axios';

export class ApiService {
  private client: AxiosInstance;

  constructor(baseURL: string) {
    this.client = axios.create({
      baseURL: baseURL + '/api',
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json'
      }
    });
  }

  async health(): Promise<any> {
    const response = await this.client.get('/health');
    return response.data;
  }

  async scanFiles(request: any): Promise<any> {
    const response = await this.client.post('/scan', request);
    return response.data.data;
  }

  async generateFixes(request: any): Promise<any> {
    const response = await this.client.post('/fix/generate', request);
    return response.data.data;
  }

  async applyFixes(request: any): Promise<any> {
    const response = await this.client.post('/fix/apply', request);
    return response.data.data;
  }
}