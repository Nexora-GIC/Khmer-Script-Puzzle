import { NotImplementedException } from '@nestjs/common';

/** Contract-only endpoint: the route, request and response types exist; the logic comes later. */
export function notBuilt(): never {
  throw new NotImplementedException('not built yet');
}
