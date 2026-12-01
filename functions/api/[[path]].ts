import { handleApiRequest } from '../../worker/router';
import type { Env } from '../../worker/types';

export const onRequest: PagesFunction<Env> = (context) => {
  return handleApiRequest(context.request, context.env, {
    waitUntil: (promise: Promise<unknown>) => context.waitUntil(promise),
  });
};
