import { Client, InMemoryTransport } from '@modelcontextprotocol/client';
import { createPnyxServer } from '../../src/server/create';
import type { DeckServices, ServerOptions } from '../../src/ports';

export interface Connected {
  readonly client: Client;
  close(): Promise<void>;
}

/** A real client over an in-memory transport, so tests go through the protocol and the SDK validation. */
export async function connect(
  services: DeckServices,
  options: Partial<ServerOptions> = {},
): Promise<Connected> {
  const server = createPnyxServer(services, { version: '1.2.3', maxTrust: 'extended', ...options });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  const client = new Client({ name: 'test', version: '1.0.0' });
  await client.connect(clientSide);
  return {
    client,
    close: async () => {
      await client.close();
      await server.close();
    },
  };
}

export interface TextBlock {
  type: string;
  text?: string;
}

export const textOf = (result: { content?: unknown }): string =>
  ((result.content ?? []) as TextBlock[])
    .filter((c) => c.type === 'text')
    .map((c) => c.text ?? '')
    .join('\n');

export const data = (result: { structuredContent?: unknown }): Record<string, unknown> =>
  (result.structuredContent ?? {}) as Record<string, unknown>;
