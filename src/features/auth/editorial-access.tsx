"use client";
import Link from "next/link";
import { useUser } from "@/components/shell";

export function EditorialAccessNotice() {
  const user = useUser();
  if (user.role !== "admin") return null;
  return (
    <div className="alert info">
      <div>
        <strong>Você está usando a conta de administração.</strong>
        <p>
          Para criar e editar pautas e matérias, cadastre uma conta de editor-chefe ou editor em
          Administração → Adicionar pessoa. Depois saia desta conta e entre com o novo e-mail e
          senha.
        </p>
        <Link href="/admin" className="text-link">
          Cadastrar acesso editorial
        </Link>
      </div>
    </div>
  );
}
