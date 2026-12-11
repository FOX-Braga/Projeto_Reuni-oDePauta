"use client";
import Link from "next/link";
import { EmptyState, PageTitle, State } from "@/components/ui";
import { useBroadcastFeatures } from "@/components/shell";
import { useResource } from "@/hooks/use-resource";
import type { BroadcastAccess, BroadcastModule } from "./access";

export function BroadcastNavigationView({ module }: { module: BroadcastModule }) {
  const features = useBroadcastFeatures();
  const access = useResource<BroadcastAccess>(
    `${module === "rundown" ? "rundowns" : "teleprompter"}/access`,
  );
  const rundown = module === "rundown";
  const other = rundown ? "teleprompter" : "rundown";
  return (
    <>
      <PageTitle
        eyebrow="PRODUÇÃO DO JORNAL"
        title={rundown ? "Espelho do Jornal" : "Teleprompter"}
        description={
          rundown
            ? "Planejamento das edições, blocos e itens do jornal."
            : "Roteiros para apresentação do jornal."
        }
      />
      <div className="panel">
        <State loading={access.loading} error={access.error} retry={access.reload}>
          {access.data && (
            <EmptyState
              title={rundown ? "Espelho em preparação" : "Teleprompter em preparação"}
              description={
                rundown
                  ? "A criação de edições, a organização dos blocos e a execução do jornal ainda não estão disponíveis."
                  : "O modo de apresentação dos roteiros e a integração com os textos do jornal ainda não estão disponíveis."
              }
              action={
                features[other] && (
                  <Link className="btn btn-secondary" href={rundown ? "/teleprompter" : "/espelho"}>
                    {rundown ? "Ir para Teleprompter" : "Ir para Espelho do Jornal"}
                  </Link>
                )
              }
            />
          )}
        </State>
      </div>
    </>
  );
}
