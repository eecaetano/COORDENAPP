"use client";

import { FormEvent, useState } from "react";

export default function PasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage("");
    if (newPassword !== confirm) { setError("As senhas digitadas não coincidem."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/auth/password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ currentPassword, newPassword }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Não foi possível alterar a senha.");
      setCurrentPassword(""); setNewPassword(""); setConfirm(""); setMessage("Senha alterada. Use a nova senha no próximo acesso.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível alterar a senha."); }
    finally { setBusy(false); }
  }

  return (
    <form className="auth-card" onSubmit={salvar}>
      <h2>Trocar senha (opcional)</h2>
      <label>Senha atual<input autoComplete="current-password" type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} /></label>
      <label>Nova senha<input autoComplete="new-password" type="password" minLength={12} maxLength={128} required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></label>
      <label>Confirmar nova senha<input autoComplete="new-password" type="password" minLength={12} maxLength={128} required value={confirm} onChange={(e) => setConfirm(e.target.value)} /></label>
      {error && <p className="form-alert" role="alert">{error}</p>}
      {message && <p className="success-message" role="status">{message}</p>}
      <button className="button-primary" type="submit" disabled={busy}>{busy ? "Salvando…" : "Salvar nova senha"}</button>
    </form>
  );
}
