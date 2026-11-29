import { handleApiRequest, type ApiEnv } from "../../server/api-handler";

interface PagesContext {
  request: Request;
  env: ApiEnv;
}

export async function onRequest(context: PagesContext): Promise<Response> {
  return handleApiRequest(context.request, context.env);
}
