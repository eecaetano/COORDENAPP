import Link from "next/link";

const areas = [
  {
    href: "/acesso",
    icon: "↗",
    title: "Acessar a plataforma",
    description: "Entrada de professores e equipe autorizada.",
  },
  {
    href: "/professor/planos",
    icon: "▤",
    title: "Planos de aula",
    description: "Criar um plano no portal ou enviar um PDF pronto.",
  },
  {
    href: "/coordenacao",
    icon: "⌂",
    title: "Área da coordenação",
    description: "Acompanhar os envios e consultar os documentos recebidos.",
  },
  {
    href: "/admin/professores",
    icon: "⚙",
    title: "Administração",
    description: "Gerenciar professores, turmas, disciplinas e destinos.",
  },
];

export default function HomePage() {
  return (
    <div className="shell">
      <main className="main">
        <p className="eyebrow">Portal pedagógico</p>
        <h1>Documentos escolares em um só lugar.</h1>
        <p className="intro">Um espaço para preparar planos de aula, enviar documentos e acompanhar o trabalho pedagógico da escola.</p>
        <section aria-label="Áreas do portal" className="grid">
          {areas.map((area) => (
            <Link className="card" href={area.href} key={area.href}>
              <span aria-hidden="true" className="card-icon">{area.icon}</span>
              <h2>{area.title}</h2>
              <p>{area.description}</p>
            </Link>
          ))}
        </section>
        <p className="notice">Acesso destinado aos professores e profissionais cadastrados pela administração escolar.</p>
      </main>
      <footer className="footer">EE Caetano de Campos · Portal em construção</footer>
    </div>
  );
}
