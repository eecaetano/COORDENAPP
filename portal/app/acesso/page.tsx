"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function AccessPage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [users, setUsers] = useState<{ id: string; name: string; role: "teacher" | "coordination" | "admin" }[]>([]);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/auth/users", { cache: "no-store" }).then(async (response) => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Não foi possível carregar os cadastros.");
      setUsers(result.users);
    }).catch(() => setError("Não foi possível carregar os cadastros ativos."));
  }, []);

  async function entrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Não foi possível entrar.");
      const destination = result.user.role === "teacher" ? "/professor/planos" : result.user.role === "coordination" ? "/coordenacao" : "/admin/professores";
      router.replace(destination);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível entrar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="main auth-main">
      <p className="eyebrow">Acesso restrito</p>
      <h1>Entrar na plataforma</h1>
      <p className="intro">Selecione seu nome e informe a senha entregue pela administração.</p>
      <form className="auth-card" onSubmit={entrar}>
        <label>Seu nome
          <select autoComplete="username" value={userId} onChange={(event) => setUserId(event.target.value)} required>
            <option value="">Selecione seu cadastro</option>
            {users.map((user) => <option key={user.id} value={user.id}>{user.name}{user.role === "teacher" ? "" : user.role === "coordination" ? " — Coordenação" : " — Administração"}</option>)}
          </select>
        </label>
        <label>Senha
          <input autoComplete="current-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        </label>
        {error && <p className="form-alert" role="alert">{error}</p>}
        <button className="button-primary" disabled={busy} type="submit">{busy ? "Verificando…" : "Entrar"}</button>
        <p className="auth-help">Professores usam a senha compartilhada definida pela escola. A administração usa sua senha administrativa; a coordenação usa a senha individual recebida no cadastro.</p>
      </form>
    </main>
  );
}
