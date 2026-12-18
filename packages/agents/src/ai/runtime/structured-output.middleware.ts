import { createMiddleware } from "@anvia/core";

/** Only change the provider's request format. Agent.outputSchema remains mandatory. */
export const jsonObjectOutputMiddleware = createMiddleware({
  onCompletionRequest({ request }) {
    if (!request.outputSchema) return undefined;
    return {
      request: {
        ...request,
        outputSchema: undefined,
        providerOptions: {
          ...request.providerOptions,
          response_format: { type: "json_object" },
        },
      },
    };
  },
});
