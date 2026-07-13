// Base class interfaces / abstractions for adapters and providers

export class FinanceAdapter {
  async fetchStockData(ticker) {
    throw new Error('Method fetchStockData() must be implemented.');
  }

  async resolveTicker(companyName) {
    throw new Error('Method resolveTicker() must be implemented.');
  }

  async resolvePeerTicker(ticker) {
    throw new Error('Method resolvePeerTicker() must be implemented.');
  }
}

export class SearchAdapter {
  async search(query) {
    throw new Error('Method search() must be implemented.');
  }
}

export class LLMProvider {
  async generateStructuredOutput(prompt, schema) {
    throw new Error('Method generateStructuredOutput() must be implemented.');
  }
}
