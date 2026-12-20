import Link from "next/link";

export default function PlansPage() {
  return (
    <main className="main">
      <p className="eyebrow">Área do professor</p>
      <h1>Planos de aula</h1>
      <p className="intro">Escolha como deseja preparar o documento.</p>
      <p><Link className="top-link" href="/conta">Minha conta e senha</Link></p>
      <section className="grid" aria-label="Opções para enviar plano">
        <Link className="card" href="/professor/planos/novo"><span className="card-icon">✎</span><h2>Criar plano no portal</h2><p>Preencher o modelo e gerar o PDF.</p></Link>
        <Link className="card" href="/professor/planos/enviar"><span className="card-icon">⇧</span><h2>Enviar PDF pronto</h2><p>Identificar e preparar o arquivo para envio à coordenação.</p></Link>
      </section>
      <p className="notice">A turma e a disciplina serão vinculadas às atribuições autorizadas do professor, não aos textos fixos dos formulários antigos.</p>
    </main>
  );
}
