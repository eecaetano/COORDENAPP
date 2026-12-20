import type { Metadata } from "next";
import Link from "next/link";
import { currentUser } from "../lib/auth/session";
import LogoutButton from "./components/logout-button";
import "./globals.css";

export const metadata: Metadata = {
  title: "COORDENAPP | Portal Pedagógico",
  description: "Portal de atividades e documentos pedagógicos da escola.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await currentUser();
  return (
    <html lang="pt-BR">
      <body>
        <header className="topbar">
          <Link className="brand" href="/"><span className="brand-mark">C</span><span>COORDENAPP</span></Link>
          <nav className="topnav">
            {user ? <>
              <span className="nav-greeting">{user.name}</span>
              <Link className="top-link" href={user.role === "teacher" ? "/professor/planos" : user.role === "coordination" ? "/coordenacao" : "/admin/professores"}>Minha área</Link>
              <LogoutButton />
            </> : <Link className="top-link" href="/acesso">Entrar</Link>}
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
