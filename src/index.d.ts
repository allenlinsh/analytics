export interface Options {
  hostname: string;
  internalHosts?: readonly string[];
}

interface Dataset {
  writeDataPoint(point: { indexes: string[]; blobs: string[]; doubles: number[] }): void;
}

export function recordPage(request: Request, response: Response, dataset: Dataset, options: Options): void;

export function track<B extends string = 'TRAFFIC'>(options: Options & { binding?: B }): (context: {
  request: Request;
  env: Record<B, Dataset>;
  next(): Promise<Response>;
}) => Promise<Response>;
