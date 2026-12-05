import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1),
  UPLOAD_DIR: z.string().default("./data/uploads"),
  CBERS_TILES_DIR: z.string().default("./data/cbers/tiles"),
  ADAPTER_URLS: z.string().min(1),
});

export const env = envSchema.parse(process.env);

export const adapterUrls: readonly string[] = env.ADAPTER_URLS.split(",")
  .map((url) => url.trim())
  .filter((url) => url.length > 0);
