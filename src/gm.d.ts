interface GMResponse {
  status: number;
  responseText: string;
}

declare const GM: {
  getValue<T>(key: string, fallback: T): Promise<T>;
  setValue(key: string, value: unknown): Promise<void>;
  xmlHttpRequest(details: {
    method: 'GET';
    url: string;
    anonymous?: boolean;
    timeout?: number;
    onload(response: GMResponse): void;
    onerror(): void;
    ontimeout(): void;
  }): unknown;
};
