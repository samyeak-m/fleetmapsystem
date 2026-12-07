import type { Api } from "@/lib/api/types";
import { mockAdapter } from "@/lib/api/adapters/mock.adapter";
import { restAdapter } from "@/lib/api/adapters/rest.adapter";
import type { HaulApi } from "@/lib/api/haul-types";
import { haulMock } from "@/lib/api/adapters/haul.mock";
import { haulRest } from "@/lib/api/adapters/haul.rest";

/** One seam between the UI and its data source.
 *  NEXT_PUBLIC_API_MODE=rest points every screen at the real Express backend;
 *  default "mock" runs the whole app on in-memory development fixtures. */
export const API_MODE = process.env.NEXT_PUBLIC_API_MODE === "rest" ? "rest" : "mock";

export const api: Api = API_MODE === "rest" ? restAdapter : mockAdapter;

export const haul: HaulApi = API_MODE === "rest" ? haulRest : haulMock;
