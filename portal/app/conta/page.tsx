import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "../../lib/auth/session";
import PasswordForm from "./password-form";

export default async function AccountPage() {
  const user = await currentUser();
  if (!user) redirect("/acesso");
  return (
    <main className="main auth-main">
      <p className="eyebrow">Minha conta</p>
      <h1>Olá, {user.name}</h1>
      <p className="intro">{user.role === "teacher" || user.role === "admin" ? "A senha de acesso é definida pela administração e não pode ser alterada nesta tela." : "Você pode atualizar sua senha individual nesta tela."}</p>
      {user.role === "coordination" && <PasswordForm />}
      <p><Link className="top-link" href={user.role === "teacher" ? "/professor/planos" : user.role === "coordination" ? "/coordenacao" : "/admin/professores"}>Voltar à sua área</Link></p>
    </main>
  );
}
