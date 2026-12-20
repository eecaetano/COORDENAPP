import { redirect } from "next/navigation";
import { currentUser } from "../../../lib/auth/session";
import TeachersManager from "./teachers-manager";

export default async function TeachersAdminPage() {
  const user = await currentUser();
  if (!user) redirect("/acesso");
  if (user.role !== "admin") redirect(user.role === "coordination" ? "/coordenacao" : "/professor/planos");
  return <TeachersManager />;
}
