import { describe, expect, it } from "vitest";
import { passwordChangeSchema } from "@/schemas";

describe("Contrato de troca de senha", () => {
  const input = {
    current_password: "senha-atual-de-teste",
    new_password: "uma-nova-senha-de-teste",
    confirm_password: "uma-nova-senha-de-teste",
  };
  it("preserva espaços intencionais da senha", () => {
    const password = "  senha com espaços  ";
    expect(
      passwordChangeSchema.parse({ ...input, new_password: password, confirm_password: password })
        .new_password,
    ).toBe(password);
  });
  it("associa divergência ao campo de confirmação", () => {
    const result = passwordChangeSchema.safeParse({
      ...input,
      confirm_password: "outra confirmação",
    });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0].path).toEqual(["confirm_password"]);
  });
  it("recusa senha com mais de 128 caracteres", () => {
    expect(
      passwordChangeSchema.safeParse({
        ...input,
        new_password: "x".repeat(129),
        confirm_password: "x".repeat(129),
      }).success,
    ).toBe(false);
  });
});
