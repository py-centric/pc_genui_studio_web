declare module 'bun:test' {
  export function describe(name: string, fn: () => void): void;
  export function it(name: string, fn: () => void): void;
  export function expect<T>(actual: T): {
    toBe(expected: T): void;
    toBeGreaterThan(n: number): void;
    toBeGreaterThanOrEqual(n: number): void;
    toHaveLength(n: number): void;
    toContain(expected: string): void;
    not: {
      toContain(expected: string): void;
    };
  };
}
