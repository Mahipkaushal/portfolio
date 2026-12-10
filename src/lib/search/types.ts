/**
 * Provider-neutral portfolio search contract.
 *
 * The homepage and search-results UI should depend on these shapes only.
 * A future YourSearch integration can implement this contract without
 * coupling page components to its runtime, index format, or package API.
 */
export interface PortfolioSearchRequest {
  readonly query: string;
  readonly limit?: number;
  readonly filters?: Readonly<Record<string, string | readonly string[]>>;
}

export interface PortfolioSearchResult {
  readonly id: string;
  readonly title: string;
  readonly url: string;
  readonly snippet: string;
  readonly category?: string;
  readonly highlights?: readonly string[];
}

export interface PortfolioSearchResponse {
  readonly query: string;
  readonly results: readonly PortfolioSearchResult[];
  readonly total: number;
  readonly queryTimeMs?: number;
}

export interface PortfolioSearchProvider {
  search(request: PortfolioSearchRequest): Promise<PortfolioSearchResponse>;
  suggest?(query: string): Promise<readonly string[]>;
}
