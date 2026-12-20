"use client";

export default function LogoutButton() {
  async function sair() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.replace("/acesso");
  }
  return <button className="nav-button" type="button" onClick={() => void sair()}>Sair</button>;
}
