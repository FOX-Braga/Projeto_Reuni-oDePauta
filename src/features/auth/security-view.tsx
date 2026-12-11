"use client";
import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  Dialog,
  EmptyState,
  ErrorState,
  Field,
  Input,
  PageTitle,
  State,
  formatDate,
} from "@/components/ui";
import { useResource } from "@/hooks/use-resource";
import { api, ApiError } from "@/services/api";
import { passwordChangeSchema } from "@/schemas";
import type { ActiveSession } from "./types";

export function SecurityView() {
  const router = useRouter();
  const sessions = useResource<ActiveSession[]>("auth/sessions");
  const [passwords, setPasswords] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [confirm, setConfirm] = useState<ActiveSession | "others" | null>(null);

  function handleError(error: unknown) {
    setError(error instanceof Error ? error.message : "Não foi possível concluir.");
    if (error instanceof ApiError && error.status === 401) {
      router.push("/login");
      router.refresh();
    }
  }
  async function updatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    setError("");
    setSuccess("");
    const parsed = passwordChangeSchema.safeParse(passwords);
    if (!parsed.success) {
      setError(parsed.error.issues.map((issue) => issue.message).join(" "));
      return;
    }
    lock.current = true;
    setBusy(true);
    try {
      await api("auth/password", "POST", parsed.data);
      setPasswords({ current_password: "", new_password: "", confirm_password: "" });
      setSuccess("Senha alterada. As outras sessões foram encerradas; esta sessão continua ativa.");
      await sessions.reload();
    } catch (error) {
      handleError(error);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function revoke() {
    if (!confirm || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await api(
        confirm === "others" ? "auth/sessions/revoke-others" : `auth/sessions/${confirm.id}`,
        confirm === "others" ? "POST" : "DELETE",
        {},
      );
      if (confirm !== "others" && confirm.current) {
        sessionStorage.clear();
        router.push("/login");
        router.refresh();
      } else {
        setSuccess("Sessões selecionadas encerradas.");
        await sessions.reload();
      }
      setConfirm(null);
    } catch (error) {
      setConfirm(null);
      handleError(error);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <>
      <PageTitle
        eyebrow="MINHA CONTA"
        title="Segurança da conta"
        description="Altere sua senha e controle as sessões que acessam a redação."
      />
      {error && (
        <div id="security-error">
          <ErrorState message={error} />
        </div>
      )}
      {success && (
        <p className="alert" role="status">
          {success}
        </p>
      )}
      <div className="security-grid">
        <section className="panel security-panel" aria-labelledby="password-heading">
          <h2 id="password-heading">Alterar senha</h2>
          <p>Use de 12 a 128 caracteres. Ao salvar, as outras sessões serão encerradas.</p>
          <form onSubmit={updatePassword} aria-describedby={error ? "security-error" : undefined}>
            <Field label="Senha atual">
              <Input
                type="password"
                autoComplete="current-password"
                required
                maxLength={128}
                value={passwords.current_password}
                onChange={(event) =>
                  setPasswords({ ...passwords, current_password: event.target.value })
                }
              />
            </Field>
            <Field label="Nova senha" hint="De 12 a 128 caracteres, diferente da senha atual.">
              <Input
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={128}
                value={passwords.new_password}
                onChange={(event) =>
                  setPasswords({ ...passwords, new_password: event.target.value })
                }
              />
            </Field>
            <Field label="Confirmar nova senha">
              <Input
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={128}
                value={passwords.confirm_password}
                onChange={(event) =>
                  setPasswords({ ...passwords, confirm_password: event.target.value })
                }
              />
            </Field>
            <Button type="submit" busy={busy}>
              Salvar nova senha
            </Button>
          </form>
        </section>
        <section className="panel security-panel" aria-labelledby="sessions-heading">
          <h2 id="sessions-heading">Sessões ativas</h2>
          <p>Confira quando cada acesso foi iniciado e sua expiração.</p>
          <State loading={sessions.loading} error={sessions.error} retry={sessions.reload}>
            {!sessions.data?.length ? (
              <EmptyState
                title="Nenhuma sessão ativa"
                description="Entre novamente para iniciar uma sessão."
              />
            ) : (
              <>
                <ul className="security-sessions">
                  {sessions.data.map((session, index) => (
                    <li key={session.id}>
                      <div>
                        <strong>{session.current ? "Esta sessão" : `Outra sessão ${index}`}</strong>
                        <span>Iniciada em {formatDate(session.created_at)}</span>
                        <span>Expira em {formatDate(session.expires_at)}</span>
                      </div>
                      <Button
                        variant="secondary"
                        disabled={busy}
                        aria-label={
                          session.current
                            ? "Encerrar esta sessão"
                            : `Encerrar outra sessão ${index}`
                        }
                        onClick={() => setConfirm(session)}
                      >
                        Encerrar
                      </Button>
                    </li>
                  ))}
                </ul>
                <Button
                  variant="secondary"
                  disabled={busy || !sessions.data.some((session) => !session.current)}
                  onClick={() => setConfirm("others")}
                >
                  Encerrar outras sessões
                </Button>
              </>
            )}
          </State>
        </section>
      </div>
      {confirm && (
        <Dialog
          title="Encerrar sessões"
          onClose={() => {
            if (!busy) setConfirm(null);
          }}
        >
          <div>
            <p>
              {confirm === "others"
                ? "Todos os outros acessos precisarão entrar novamente."
                : confirm.current
                  ? "Você sairá da conta nesta sessão. Salve suas alterações em outras abas antes de continuar."
                  : "O acesso selecionado precisará entrar novamente."}
            </p>
            <div className="button-group">
              <Button variant="secondary" disabled={busy} onClick={() => setConfirm(null)}>
                Cancelar
              </Button>
              <Button variant="danger" busy={busy} onClick={revoke}>
                Confirmar encerramento
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}
