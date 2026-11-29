export interface HealthResponse {
  status: 'ready' | 'unavailable';
  checks: {
    database: 'up' | 'down';
    valkey: 'up' | 'down';
  };
}
