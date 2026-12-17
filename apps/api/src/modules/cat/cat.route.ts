import { createCatSchema, idSchema, paginationSchema, updateCatSchema } from "@anvia/shared";
import { Hono } from "hono";
import { authenticate } from "../../shared/middlewares/authenticate.middleware";
import { validate } from "../../shared/middlewares/validate.middleware";
import type { AuthEnv } from "../../shared/types/auth.type";
import { success } from "../../shared/utils/response";
import { catService } from "./cat.service";

export const catRoute = new Hono<AuthEnv>()
  .use("*", async (c, next) => {
    c.header("Cache-Control", "no-store");
    await next();
  })
  .use("*", authenticate)
  .post("/", validate("json", createCatSchema), async (c) => {
    const cat = await catService.create(c.get("user").id, c.req.valid("json"));
    return c.json(success(cat), 201);
  })
  .get("/", validate("query", paginationSchema), async (c) => {
    const cats = await catService.findAll(c.get("user").id, c.req.valid("query"));
    return c.json(success(cats));
  })
  .get("/:id", validate("param", idSchema), async (c) => {
    const cat = await catService.findById(c.get("user").id, c.req.valid("param").id);
    return c.json(success(cat));
  })
  .patch("/:id", validate("param", idSchema), validate("json", updateCatSchema), async (c) => {
    const cat = await catService.update(
      c.get("user").id,
      c.req.valid("param").id,
      c.req.valid("json"),
    );
    return c.json(success(cat));
  })
  .delete("/:id", validate("param", idSchema), async (c) => {
    await catService.delete(c.get("user").id, c.req.valid("param").id);
    return c.json(success(null));
  });
