import type { RequestSchema } from "@/lib/types";

export class RequestSchemaInferrer {
  inferRequestBody(controllerCode: string): RequestSchema {
    const required: string[] = [];
    const optional: string[] = [];
    const types: Record<string, string> = {};

    if (/email/i.test(controllerCode)) {
      required.push("email");
      types.email = "string";
    }
    if (/password/i.test(controllerCode)) {
      required.push("password");
      types.password = "string";
    }

    return { required, optional, types };
  }
}

export default RequestSchemaInferrer;


