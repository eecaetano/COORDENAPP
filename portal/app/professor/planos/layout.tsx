import { redirect } from "next/navigation";
import { currentUser } from "../../../lib/auth/session";

export default async function TeacherPlansLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await currentUser();
  if (!user) redirect("/acesso");
  if (user.role !== "teacher") redirect(user.role === "coordination" ? "/coordenacao" : "/admin/professores");
  return children;
}
