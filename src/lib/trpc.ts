import { createTRPCReact } from "@trpc/react-query";
import { httpLink } from "@trpc/client";
import type { AppRouter } from "@/backend/trpc/app-router";
import superjson from "superjson";

export const trpc = createTRPCReact<AppRouter>();

const getBaseUrl = () => {
  // const envUrl = process.env.EXPO_PUBLIC_RORK_API_BASE_URL;
  // if (envUrl && envUrl.length > 0) return envUrl;

  /**
   * If you are running on Android Emulator, use 10.0.2.2 instead of localhost
   */
  return "http://10.0.2.2:8081";
};

export const trpcClient = trpc.createClient({
  links: [
    httpLink({
      url: `${getBaseUrl()}/api/trpc`,
      transformer: superjson,
    }),
  ],
});