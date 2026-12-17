import React, { useState, useEffect, useCallback, Fragment, createContext, useContext } from "react";
import { Brain, Activity, ClipboardList, Stethoscope, Zap, HeartPulse, CloudRain, Users, Flame, Images, Timer, User, Printer, FileText, Copy, Check, RotateCcw, AlertTriangle, PersonStanding } from "lucide-react";

/* ---------- identificação do paciente, compartilhada entre as abas ---------- */
const PacienteCtx = createContext({ nome: "", idade: "", data: "" });

/* ---------- cada escala publica seu resultado para o relatório consolidado ----------
   A aba ativa é a única montada, então o que foi publicado fica guardado no App. */
const RelatorioCtx = createContext(() => {});
const DadosCtx = createContext({});
function usePublicar(id, dados) {
  const publicar = useContext(RelatorioCtx);
  const chave = JSON.stringify(dados);
  useEffect(() => { publicar(id, JSON.parse(chave)); }, [id, chave, publicar]);
}
const hojeISO = () => new Date().toISOString().slice(0, 10);
const fmtData = (iso) => (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split("-").reverse().join("/") : iso || "");
/* 0.5 → "0,5" */
const dec = (n) => String(n).replace(".", ",");
/* rebaixa a inicial para encaixar o rótulo na frase, sem estragar sigla (CCL, MEEM, BBRC...) */
const minusc = (s) => {
  const t = String(s ?? "");
  return /^[A-ZÀ-Ý]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1);
};

/* linha pontilhada de formulário, usada só na impressão */
function Campo({ rot, valor, w = "180px" }) {
  return (
    <span className="whitespace-nowrap">
      {rot}:{" "}
      <span className="inline-block border-b border-black align-bottom px-1" style={{ minWidth: w }}>
        {valor || " "}
      </span>
    </span>
  );
}

function FichaCabecalho({ titulo, extra }) {
  const p = useContext(PacienteCtx);
  return (
    <div className="mb-3">
      <h1 className="text-center text-sm font-bold uppercase tracking-wide">{titulo}</h1>
      <div className="mt-3 text-[11px] leading-7">
        <div><Campo rot="Nome do paciente" valor={p.nome} w="320px" /></div>
        <div className="flex flex-wrap gap-x-6">
          <Campo rot="Idade" valor={p.idade ? `${p.idade} anos` : ""} w="70px" />
          <Campo rot="Data da avaliação" valor={fmtData(p.data)} w="110px" />
        </div>
        {extra}
      </div>
    </div>
  );
}

function FichaRodape() {
  return (
    <div className="mt-10 text-[11px]">
      <Campo rot="Assinatura e carimbo" valor="" w="320px" />
      <p className="mt-6 text-[9px] text-neutral-500 border-t border-neutral-300 pt-2">
        Documento gerado pelo NeuroCalc. Instrumento de rastreio — não substitui o julgamento clínico.
      </p>
    </div>
  );
}

function BotaoImprimir({ label = "Imprimir / salvar em PDF" }) {
  return (
    <button onClick={() => window.print()}
      className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-700 text-white text-sm font-semibold hover:bg-slate-800">
      <Printer size={16} /> {label}
    </button>
  );
}

/* dois pentágonos que se cruzam — estímulo da praxia construtiva do MEEM.
   A interseção é um quadrilátero, como na figura original. */
function Pentagonos({ w = 150 }) {
  return (
    <svg viewBox="0 0 114 92" width={w} height={(w * 92) / 114} className="block">
      <polygon points="38,12 66.5,32.7 55.6,66.3 20.4,66.3 9.5,32.7" fill="none" stroke="#000" strokeWidth="1.1" />
      <polygon points="76,26 104.5,46.7 93.6,80.3 58.4,80.3 47.5,46.7" fill="none" stroke="#000" strokeWidth="1.1" />
    </svg>
  );
}

/* tabela simples da ficha impressa */
function FichaTabela({ cols, linhas, total }) {
  return (
    <table className="w-full border-collapse text-[11px]">
      <thead>
        <tr>
          {cols.map((c, i) => (
            <th key={i} className={"border border-black px-2 py-1 font-bold " + (i === 0 ? "text-left" : "text-center w-16")}>{c}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {linhas.map((l, i) => (
          <tr key={i}>
            {l.map((c, j) => (
              <td key={j} className={"border border-black px-2 py-1 " + (j === 0 ? "" : "text-center")}>{c}</td>
            ))}
          </tr>
        ))}
        {total && (
          <tr className="font-bold">
            {total.map((c, j) => (
              <td key={j} className={"border border-black px-2 py-1 " + (j === 0 ? "" : "text-center")}>{c}</td>
            ))}
          </tr>
        )}
      </tbody>
    </table>
  );
}

/* ---------- clipboard ---------- */
function copyToClipboard(text, onOk) {
  const done = () => onOk();
  const fallback = () => {
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.focus(); ta.select();
    try { document.execCommand("copy"); done(); } catch {}
    document.body.removeChild(ta);
  };
  try {
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    else fallback();
  } catch { fallback(); }
}
function useCopyOk() {
  const [ok, setOk] = useState(false);
  const fire = (text) => copyToClipboard(text, () => { setOk(true); setTimeout(() => setOk(false), 1800); });
  return [ok, fire];
}

/* ---------- shared UI ---------- */
function Picker({ value, onChange, options = [0, 1, 2, 3, 4] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const sel = value === o;
        return (
          <button key={o} onClick={() => onChange(o)}
            className={"min-w-[2.4rem] px-2 py-1.5 rounded-lg text-sm font-semibold border transition-colors " +
              (sel ? "bg-teal-600 border-teal-600 text-white shadow-sm"
                   : "bg-white border-slate-200 text-slate-600 hover:border-teal-400 hover:text-teal-700")}>
            {dec(o)}
          </button>
        );
      })}
    </div>
  );
}

/* Cada nota com o seu significado escrito dentro do próprio botão, para não
   ser preciso abrir a legenda a cada item. */
function OptionList({ value, onChange, options = [0, 1, 2, 3, 4], labels }) {
  return (
    <div className="space-y-1">
      {options.map((o, i) => {
        const sel = value === o;
        return (
          <button key={o} onClick={() => onChange(o)}
            className={"w-full flex items-start gap-2.5 text-left px-2 py-1.5 rounded-lg border transition-colors " +
              (sel ? "bg-teal-50 border-teal-400"
                   : "bg-white border-slate-200 hover:border-teal-300 hover:bg-teal-50/40")}>
            <span className={"shrink-0 w-7 text-center py-0.5 rounded-md text-xs font-bold " +
              (sel ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-500")}>{dec(o)}</span>
            <span className={"text-[13px] leading-snug pt-0.5 " +
              (sel ? "text-teal-900 font-medium" : "text-slate-600")}>{labels[i]}</span>
          </button>
        );
      })}
    </div>
  );
}

function ScoredItem({ label, bold, value, options = [0, 1, 2, 3, 4], desc, hint, onChange }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <div className="mb-2">
        <span className={"text-sm " + (bold ? "font-semibold text-slate-800" : "text-slate-700")}>{label}</span>
        {hint && <p className="text-xs text-slate-400 mt-1 leading-relaxed">{hint}</p>}
      </div>
      {desc
        ? <OptionList value={value} onChange={onChange} options={options} labels={desc} />
        : <Picker value={value} onChange={onChange} options={options} />}
    </div>
  );
}

function CheckChip({ checked, onToggle, children }) {
  return (
    <button onClick={onToggle}
      className={"flex items-center gap-2 px-3 py-2 rounded-lg text-sm border text-left transition-colors w-full " +
        (checked ? "bg-teal-50 border-teal-300 text-teal-800" : "bg-white border-slate-200 text-slate-600 hover:border-teal-300")}>
      <span className={"w-4 h-4 rounded border flex items-center justify-center shrink-0 " +
        (checked ? "bg-teal-600 border-teal-600" : "border-slate-300")}>
        {checked && <Check size={12} className="text-white" />}
      </span>
      <span>{children}</span>
    </button>
  );
}

function CheckBox({ checked, onToggle }) {
  return (
    <button onClick={onToggle}
      className={"w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 " +
        (checked ? "bg-teal-600 border-teal-600" : "bg-white border-slate-300 hover:border-teal-300")}>
      {checked && <Check size={16} className="text-white" />}
    </button>
  );
}

function NumField({ value, onChange, max = 90, suffix }) {
  return (
    <div className="flex items-center gap-1">
      <button onClick={() => onChange(Math.max(0, value - 1))} className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 font-bold hover:bg-slate-200">−</button>
      <input type="number" value={value} min={0} max={max}
        onChange={(e) => { let v = parseInt(e.target.value || "0", 10); if (isNaN(v)) v = 0; onChange(Math.max(0, Math.min(max, v))); }}
        className="w-14 text-center rounded-lg border border-slate-200 py-1.5 text-sm font-semibold text-slate-800 focus:border-teal-400 outline-none" />
      <button onClick={() => onChange(Math.min(max, value + 1))} className="w-8 h-8 rounded-lg bg-teal-100 text-teal-700 font-bold hover:bg-teal-200">+</button>
      {suffix && <span className="text-xs text-slate-400 ml-1">{suffix}</span>}
    </div>
  );
}

function NumRow({ label, hint, value, onChange, max, suffix }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
      <div className="min-w-0"><div className="text-sm text-slate-700">{label}</div>{hint && <div className="text-xs text-slate-400">{hint}</div>}</div>
      <NumField value={value} onChange={onChange} max={max} suffix={suffix} />
    </div>
  );
}

function Badge({ children, tone = "teal" }) {
  const map = {
    teal: "bg-teal-50 text-teal-700 border-teal-200",
    slate: "bg-slate-100 text-slate-600 border-slate-200",
    amber: "bg-amber-50 text-amber-700 border-amber-200",
  };
  return <span className={"inline-block px-2.5 py-1 rounded-full text-xs font-semibold border " + map[tone]}>{children}</span>;
}

function ResultBar({ title, value, suffix, tone = "teal", note, compact }) {
  const map = { teal: "from-teal-500 to-teal-600", amber: "from-amber-500 to-amber-600", red: "from-red-500 to-red-600", slate: "from-slate-500 to-slate-600" };
  return (
    <div className={"rounded-2xl bg-gradient-to-br text-white p-4 shadow-sm " + map[tone]}>
      <div className="text-xs uppercase tracking-wide opacity-80">{title}</div>
      <div className="flex items-baseline gap-1">
        <span className={compact ? "text-2xl font-bold" : "text-3xl font-bold"}>{value}</span>
        {suffix && <span className="text-lg font-medium opacity-80">{suffix}</span>}
      </div>
      {note && <div className="text-xs opacity-90 mt-0.5">{note}</div>}
    </div>
  );
}

function CopyBlock({ text, onCopy, ok, onReset }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
      <div className="text-xs text-slate-600 leading-relaxed bg-white rounded-lg border border-slate-200 p-2.5">{text}</div>
      <div className="flex gap-2">
        <button onClick={onCopy} className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700">
          {ok ? <><Check size={16} /> Copiado!</> : <><Copy size={16} /> Copiar em linha</>}
        </button>
        <button onClick={onReset} className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-100">
          <RotateCcw size={15} /> Zerar
        </button>
      </div>
    </div>
  );
}

/* ================= MEEM ================= */
const meemSections = [
  { key: "ot", title: "Orientação temporal", note: "Pergunte ao paciente. 1 ponto para cada resposta correta.", items: [
    { q: "Que dia é hoje?" },
    { q: "Em que mês estamos?" },
    { q: "Em que ano estamos?" },
    { q: "Em que dia da semana estamos?" },
    { q: "Qual é a hora aproximada?", hint: "aceitar variação de mais ou menos uma hora" },
  ] },
  { key: "oe", title: "Orientação espacial", note: "Pergunte ao paciente. 1 ponto para cada resposta correta.", items: [
    { q: "Em qual local nós estamos?", hint: "apontando para o chão: consultório, dormitório, sala" },
    { q: "Que local é este aqui?", hint: "apontando ao redor, num sentido mais amplo: hospital, casa de repouso, própria casa" },
    { q: "Em qual bairro nós estamos?", hint: "ou o nome de uma rua próxima" },
    { q: "Em que cidade nós estamos?" },
    { q: "Em que estado nós estamos?" },
  ] },
  { key: "reg", title: "Memória de registro", note: "Diga 3 palavras (1 ponto cada). Edite abaixo as palavras usadas.", words: true, len: 3 },
  { key: "ac", title: "Atenção e cálculo", calc: true, len: 5,
    note: "Subtrair 100 − 7 sucessivamente. Se o paciente não conseguir, use a soletração de MUNDO ao contrário. Vale a tarefa com melhor aproveitamento.",
    items: ["93", "86", "79", "72", "65"], mundo: ["O", "D", "N", "U", "M"] },
  { key: "evoc", title: "Memória de evocação", note: "Marque cada palavra recordada corretamente.", evoc: true, len: 3 },
  { key: "nom", title: "Nomeação", note: "Mostrar os objetos e pedir o nome.", items: ["Relógio", "Caneta"] },
  { key: "rep", title: "Repetição", note: "Pedir para repetir a frase.", items: ["“Nem aqui, nem ali, nem lá”"] },
  { key: "com", title: "Comando verbal (3 etapas)", note: "Entregar uma folha e dar o comando completo.", items: ["Pega o papel com a mão direita", "Dobra ao meio", "Coloca no chão"] },
  { key: "leit", title: "Leitura", note: "Mostrar a frase escrita e pedir para ler e executar.", items: ["“FECHE OS OLHOS”"] },
  { key: "esc", title: "Escrita", items: ["Escreve uma frase completa (sujeito + verbo, com sentido)"] },
  { key: "cop", title: "Praxia construtiva", items: ["Copia os 2 pentágonos que se cruzam"] },
];
const meemCutoffs = [["Analfabeto", "20"], ["1–4 anos", "25"], ["5–8 anos", "26"], ["9–11 anos", "28"], ["> 11 anos", "29"]];

/* agrupamento e texto de cada item na ficha impressa */
const meemGrupos = { ot: "Orientação", reg: "Registro", ac: "Atenção e cálculo", evoc: "Evocação", nom: "Linguagem" };
const meemFicha = {
  ot: () => "Qual é o dia, o mês, o ano, o dia da semana e a hora aproximada (tolerância de uma hora).",
  oe: () => "Em qual local estamos (específico, apontando o chão) e que local é este (amplo), bairro ou rua próxima, cidade e estado.",
  reg: (w) => `Dizer três palavras: ${w.join(", ")}. Pedir para prestar atenção, pois terá de repeti-las mais tarde.`,
  ac: (_, x) => `Subtrair 100 − 7 (93, 86, 79, 72, 65). Alternativo: soletrar MUNDO ao contrário (O, D, N, U, M). Vale a tarefa com melhor aproveitamento.${x}`,
  evoc: (w) => `Perguntar pelas três palavras anteriores: ${w.join(", ")}.`,
  nom: () => "Nomear dois objetos: relógio e caneta.",
  rep: () => "Repetir: “Nem aqui, nem ali, nem lá”.",
  com: () => "Comando de três estágios, dito de uma só vez: pegar o papel com a mão direita, dobrar ao meio e colocar no chão.",
  leit: () => "Ler (só com os olhos) e executar: FECHE OS OLHOS.",
  esc: () => "Escrever uma frase completa, com começo, meio e fim.",
  cop: () => "Copiar o desenho dos dois pentágonos que se cruzam.",
};

function MEEM() {
  const [checked, setChecked] = useState({});
  const [words, setWords] = useState(["CARRO", "VASO", "TIJOLO"]);
  const [mundoOn, setMundoOn] = useState(false);
  const [escIdx, setEscIdx] = useState(null);
  const [ok, fire] = useCopyOk();
  const toggle = (id) => setChecked((p) => ({ ...p, [id]: !p[id] }));
  const lenOf = (s) => (s.items ? s.items.length : s.len);
  const conta = (pref, n) => { let c = 0; for (let i = 0; i < n; i++) if (checked[`${pref}-${i}`]) c++; return c; };

  /* atenção e cálculo: vale a tarefa com melhor aproveitamento (subtração ou MUNDO) */
  const acSub = conta("ac", 5);
  const acMundo = conta("mundo", 5);
  const acScore = Math.max(acSub, acMundo);
  const acTarefa = acMundo > acSub ? "soletração de MUNDO" : "subtração de 7";

  const score = (s) => (s.calc ? acScore : conta(s.key, lenOf(s)));
  const total = meemSections.reduce((a, s) => a + score(s), 0);

  /* corte por escolaridade (Brucki et al., 2003); abaixo do corte = suspeito */
  const corte = escIdx === null ? null : parseInt(meemCutoffs[escIdx][1], 10);
  const abaixo = corte === null ? total < 24 : total < corte;
  const notaRes = corte === null
    ? (total < 24 ? "Abaixo do corte clássico (24) — escolha a escolaridade para o corte específico"
                  : "Acima do corte clássico (24) — escolha a escolaridade para o corte específico")
    : `${abaixo ? "Abaixo" : "Dentro"} do esperado para ${minusc(meemCutoffs[escIdx][0])} (corte ${corte})`;

  const text = `MEEM (Mini-Exame do Estado Mental): ${total}/30. ` +
    meemSections.map((s) => `${minusc(s.title)} ${score(s)}/${lenOf(s)}`).join(", ") + ". " +
    `Em atenção e cálculo valeu a ${acTarefa}` +
    (mundoOn || acMundo > 0 ? ` (subtração ${acSub}/5, MUNDO ${acMundo}/5). ` : ". ") +
    (corte === null ? "" : `Escolaridade ${minusc(meemCutoffs[escIdx][0])}, corte ${corte}: ${abaixo ? "abaixo" : "dentro"} do esperado.`);

  /* só entra no relatório se foi de fato aplicada — abrir a aba não basta */
  const tocado = escIdx !== null || Object.values(checked).some(Boolean);
  usePublicar("meem", !tocado ? null : {
    total, corte, abaixo,
    escolaridade: escIdx === null ? null : meemCutoffs[escIdx][0],
    dominios: meemSections.map((s) => [s.title, score(s), lenOf(s)]),
    acTarefa, acSub, acMundo, usouMundo: mundoOn || acMundo > 0,
  });

  return (
    <>
    <div className="space-y-4 print:hidden">
      <ResultBar title="Pontuação" value={`${total}`} suffix="/30" tone={abaixo ? "amber" : "teal"} note={notaRes} />
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
        <p className="font-semibold text-slate-700 mb-1.5">Escolaridade — toque para aplicar o corte (Brucki et al., 2003):</p>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {meemCutoffs.map(([e, c], i) => {
            const sel = escIdx === i;
            return (
              <button key={e} onClick={() => setEscIdx(sel ? null : i)}
                className={"rounded-lg border px-2 py-1.5 text-left transition-colors " +
                  (sel ? "bg-teal-600 border-teal-600 text-white shadow-sm" : "bg-white border-slate-200 hover:border-teal-300")}>
                <div className={"text-[11px] " + (sel ? "text-teal-50" : "text-slate-500")}>{e}</div>
                <div className={"font-bold " + (sel ? "text-white" : "text-slate-700")}>{c}</div>
              </button>
            );
          })}
        </div>
      </div>
      {meemSections.map((s) => (
        <div key={s.key} className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="flex items-center justify-between mb-1">
            <span className="font-semibold text-slate-800 text-sm">{s.title}</span>
            <Badge>{score(s)}/{lenOf(s)}</Badge>
          </div>
          {s.note && <p className="text-xs text-slate-400 mb-2">{s.note}</p>}
          {s.calc ? (
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-semibold text-slate-600">Subtração 100 − 7</span>
                  <Badge tone={acSub >= acMundo ? "teal" : "slate"}>{acSub}/5{acSub >= acMundo ? " · conta" : ""}</Badge>
                </div>
                <div className="grid gap-2 sm:grid-cols-5 grid-cols-3">
                  {s.items.map((it, i) => (
                    <CheckChip key={i} checked={!!checked[`ac-${i}`]} onToggle={() => toggle(`ac-${i}`)}>{it}</CheckChip>
                  ))}
                </div>
              </div>

              {mundoOn || acMundo > 0 ? (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-semibold text-slate-600">Soletrar MUNDO ao contrário</span>
                    <Badge tone={acMundo > acSub ? "teal" : "slate"}>{acMundo}/5{acMundo > acSub ? " · conta" : ""}</Badge>
                  </div>
                  <div className="grid gap-2 grid-cols-5">
                    {s.mundo.map((l, i) => (
                      <CheckChip key={i} checked={!!checked[`mundo-${i}`]} onToggle={() => toggle(`mundo-${i}`)}>{l}</CheckChip>
                    ))}
                  </div>
                  <button onClick={() => { setMundoOn(false); setChecked((p) => { const n = { ...p }; s.mundo.forEach((_, i) => delete n[`mundo-${i}`]); return n; }); }}
                    className="text-[11px] text-slate-400 hover:text-teal-600 mt-1.5">
                    Remover a soletração
                  </button>
                </div>
              ) : (
                <button onClick={() => setMundoOn(true)}
                  className="w-full rounded-lg border border-dashed border-slate-300 px-3 py-2 text-xs font-semibold text-slate-500 hover:border-teal-400 hover:text-teal-700 transition-colors">
                  Não conseguiu a subtração? Usar MUNDO (ODNUM)
                </button>
              )}
            </div>
          ) : s.words ? (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-2">
                  <CheckBox checked={!!checked[`reg-${i}`]} onToggle={() => toggle(`reg-${i}`)} />
                  <input value={words[i]} placeholder={`Palavra ${i + 1}`}
                    onChange={(e) => setWords((w) => { const n = [...w]; n[i] = e.target.value; return n; })}
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-teal-400 outline-none" />
                </div>
              ))}
            </div>
          ) : s.evoc ? (
            <div className="grid gap-2 sm:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <CheckChip key={i} checked={!!checked[`evoc-${i}`]} onToggle={() => toggle(`evoc-${i}`)}>
                  {words[i] || `Palavra ${i + 1}`}
                </CheckChip>
              ))}
            </div>
          ) : (
            <div className={"grid gap-2 " + (s.items.some((it) => it.hint) ? "grid-cols-1" : s.items.length > 1 ? "sm:grid-cols-2" : "grid-cols-1")}>
              {s.items.map((it, i) => (
                <CheckChip key={i} checked={!!checked[`${s.key}-${i}`]} onToggle={() => toggle(`${s.key}-${i}`)}>
                  {typeof it === "string" ? it : (
                    <>
                      {it.q}
                      {it.hint && <span className="block text-xs text-slate-400 mt-0.5">{it.hint}</span>}
                    </>
                  )}
                </CheckChip>
              ))}
            </div>
          )}
        </div>
      ))}
      <CopyBlock text={text} ok={ok} onCopy={() => fire(text)} onReset={() => { setChecked({}); setMundoOn(false); }} />
      <BotaoImprimir />
    </div>

    {/* ficha para impressão / PDF */}
    <div className="hidden print:block text-black">
      <FichaCabecalho titulo="Mini-Exame do Estado Mental (MEEM)"
        extra={<div><Campo rot="Escolaridade (anos completos de estudo)" valor={escIdx === null ? "" : meemCutoffs[escIdx][0]} w="150px" /></div>} />
      <table className="w-full border-collapse text-[10.5px]">
        <tbody>
          {meemSections.map((s) => {
            const extraAc = s.calc && (mundoOn || acMundo > 0)
              ? ` Valeu a ${acTarefa}: subtração ${acSub}/5, MUNDO ${acMundo}/5.` : "";
            return (
              <Fragment key={s.key}>
                {meemGrupos[s.key] && (
                  <tr>
                    <td colSpan={3} className="border border-black px-2 py-1 font-bold uppercase text-[10px] bg-neutral-100">
                      {meemGrupos[s.key]}
                    </td>
                  </tr>
                )}
                <tr>
                  <td className="border border-black px-2 py-1 align-top">
                    {meemFicha[s.key](words, extraAc)}
                    {s.key === "cop" && (
                      <div className="mt-1 flex items-start gap-3">
                        <Pentagonos w={132} />
                        <div className="flex-1 border border-dashed border-neutral-400 h-[106px] relative">
                          <span className="absolute top-1 left-1 text-[8px] text-neutral-500 uppercase tracking-wide">Cópia do paciente</span>
                        </div>
                      </div>
                    )}
                  </td>
                  <td className="border border-black px-2 py-1 text-center w-10 align-top font-bold">{lenOf(s)}</td>
                  <td className="border border-black px-2 py-1 text-center w-12 align-top font-bold">{score(s)}</td>
                </tr>
              </Fragment>
            );
          })}
          <tr className="font-bold">
            <td className="border border-black px-2 py-1 uppercase">Total</td>
            <td className="border border-black px-2 py-1 text-center">30</td>
            <td className="border border-black px-2 py-1 text-center">{total}</td>
          </tr>
        </tbody>
      </table>
      <p className="mt-2 text-[10px]">
        <b>Interpretação:</b> {corte === null
          ? `${total}/30. Corte clássico 24 — escolaridade não informada.`
          : `${total}/30, ${abaixo ? "abaixo" : "dentro"} do esperado para escolaridade ${minusc(meemCutoffs[escIdx][0])} (corte ${corte}).`}
        {" "}Cortes por escolaridade (Brucki et al., 2003): {meemCutoffs.map(([e, c]) => `${minusc(e)} ${c}`).join(" · ")}.
      </p>
      <FichaRodape />
    </div>
    </>
  );
}

/* ================= UPDRS MOTOR (clássico /108) ================= */
const dBradi = ["Normal", "Discreto: leve lentidão e/ou redução de amplitude", "Leve: lentidão e fadiga moderadas; amplitude reduz no meio da tarefa", "Moderado: interrupções frequentes ou bloqueio; amplitude reduz cedo", "Grave: mal consegue ou não consegue executar"];
const dTremRep = ["Ausente", "Discreto e infrequente", "Leve em amplitude e persistente, ou moderado e intermitente", "Moderado em amplitude e presente na maior parte do tempo", "Acentuado e presente quase sempre"];
const dTremAcao = ["Ausente", "Discreto, presente com o movimento", "Moderado em amplitude com o movimento", "Moderado em amplitude na postura e na ação", "Acentuado; interfere na alimentação"];
const dRig = ["Ausente", "Discreta ou detectável só com manobra de ativação", "Leve a moderada", "Acentuada, mas amplitude completa é alcançada", "Grave; amplitude de movimento limitada"];
const dFala = ["Normal", "Discreta perda de expressão, dicção ou volume", "Monótona/arrastada, mas compreensível (moderada)", "Difícil de entender em parte", "Ininteligível"];
const dFacial = ["Normal", "Hipomimia mínima ('face de pôquer')", "Diminuição discreta porém anormal da expressão", "Hipomimia moderada; lábios entreabertos parte do tempo", "Face em máscara; lábios afastados; perda acentuada"];
const dLevantar = ["Normal", "Lento ou precisa de mais de uma tentativa", "Apoia-se nos braços da cadeira", "Tende a cair para trás; levanta sozinho com esforço", "Incapaz sem ajuda"];
const dPostura = ["Ereta/normal", "Levemente curvada (pode ser normal para idoso)", "Moderadamente curvada; pode inclinar para um lado", "Curvatura acentuada/cifose; inclinação moderada", "Flexão acentuada; anormalidade postural extrema"];
const dMarcha = ["Normal", "Lenta; passos curtos arrastados, sem propulsão", "Anda com dificuldade, pouca/nenhuma ajuda; festinação", "Distúrbio grave; necessita assistência", "Não consegue andar mesmo com ajuda"];
const dEstab = ["Normal; recupera-se", "Retropulsão, mas recupera sem ajuda", "Sem resposta postural; cairia se não amparado", "Muito instável; perde o equilíbrio espontaneamente", "Incapaz de ficar em pé sem apoio"];
const dBradiCorp = ["Nenhuma", "Lentidão mínima (pode ser normal); leve redução de amplitude", "Lentidão/pobreza de movimento leves, claramente anormais", "Lentidão moderada, pobreza ou pequena amplitude", "Lentidão acentuada, pobreza ou amplitude muito reduzida"];

const updrsItems = [
  { key: "fala", label: "Fala", desc: dFala },
  { key: "facial", label: "Expressão facial", desc: dFacial },
  { key: "trep_cabeca", group: "Tremor de repouso", label: "Cabeça / face", desc: dTremRep },
  { key: "trep_md", group: "Tremor de repouso", label: "Mão direita", desc: dTremRep },
  { key: "trep_me", group: "Tremor de repouso", label: "Mão esquerda", desc: dTremRep },
  { key: "trep_pd", group: "Tremor de repouso", label: "Perna direita", desc: dTremRep },
  { key: "trep_pe", group: "Tremor de repouso", label: "Perna esquerda", desc: dTremRep },
  { key: "tacao_md", group: "Tremor de ação / postural", label: "Mão direita", desc: dTremAcao },
  { key: "tacao_me", group: "Tremor de ação / postural", label: "Mão esquerda", desc: dTremAcao },
  { key: "rig_pescoco", group: "Rigidez", label: "Pescoço", desc: dRig },
  { key: "rig_md", group: "Rigidez", label: "Mão direita", desc: dRig },
  { key: "rig_me", group: "Rigidez", label: "Mão esquerda", desc: dRig },
  { key: "rig_pd", group: "Rigidez", label: "Perna direita", desc: dRig },
  { key: "rig_pe", group: "Rigidez", label: "Perna esquerda", desc: dRig },
  { key: "toque_d", group: "Toque de dedos", label: "Direita", desc: dBradi },
  { key: "toque_e", group: "Toque de dedos", label: "Esquerda", desc: dBradi },
  { key: "mmaos_d", group: "Movimentos das mãos", label: "Direita", desc: dBradi },
  { key: "mmaos_e", group: "Movimentos das mãos", label: "Esquerda", desc: dBradi },
  { key: "malt_d", group: "Movimentos alternados rápidos", label: "Direita", desc: dBradi },
  { key: "malt_e", group: "Movimentos alternados rápidos", label: "Esquerda", desc: dBradi },
  { key: "agil_d", group: "Agilidade das pernas", label: "Direita", desc: dBradi },
  { key: "agil_e", group: "Agilidade das pernas", label: "Esquerda", desc: dBradi },
  { key: "levantar", label: "Levantar da cadeira", desc: dLevantar },
  { key: "postura", label: "Postura", desc: dPostura },
  { key: "marcha", label: "Marcha", desc: dMarcha },
  { key: "estab", label: "Estabilidade postural", desc: dEstab },
  { key: "bradi", label: "Bradicinesia corporal", desc: dBradiCorp },
];
const updrsDys = [
  { key: "dys_dur", label: "Duração das discinesias", desc: ["Nenhuma", "≤ 25% do dia", "26–50% do dia", "51–75% do dia", "> 75% do dia"] },
  { key: "dys_incap", label: "Incapacidade", desc: ["Sem incapacidade", "Discreta", "Leve", "Moderada", "Completa/grave"] },
  { key: "dys_dor", label: "Dor (discinesia)", desc: ["Sem dor", "Discreta", "Leve", "Moderada", "Grave"] },
];

function UPDRS() {
  const init = Object.fromEntries([...updrsItems, ...updrsDys].map((d) => [d.key, 0]));
  const [s, setS] = useState(init);
  const [ok, fire] = useCopyOk();
  const set = (k, v) => setS((p) => ({ ...p, [k]: v }));
  const g = (k) => s[k] ?? 0;
  const total = updrsItems.reduce((a, it) => a + g(it.key), 0);
  const pct = dec(((total / 108) * 100).toFixed(2));
  const dysSum = g("dys_dur") + g("dys_incap") + g("dys_dor");
  const dysText = dysSum === 0
    ? `Não há discinesias (duração: ${g("dys_dur")}, incapacidade: ${g("dys_incap")}, dor: ${g("dys_dor")}).`
    : `Discinesias presentes (duração: ${g("dys_dur")}, incapacidade: ${g("dys_incap")}, dor: ${g("dys_dor")}).`;
  const text =
    `UPDRS - Exame Motor: Pontuação total ${total}/108 (${pct}%). ` +
    `Fala ${g("fala")}, expressão facial ${g("facial")}, ` +
    `tremor de repouso cabeça ${g("trep_cabeca")}, mão direita ${g("trep_md")}, mão esquerda ${g("trep_me")}, perna direita ${g("trep_pd")}, perna esquerda ${g("trep_pe")}, ` +
    `tremor de ação/postural mão direita ${g("tacao_md")}, mão esquerda ${g("tacao_me")}, ` +
    `rigidez: pescoço ${g("rig_pescoco")}, mão direita ${g("rig_md")}, mão esquerda ${g("rig_me")}, perna direita ${g("rig_pd")}, perna esquerda ${g("rig_pe")}, ` +
    `toque de dedos: direita ${g("toque_d")}, esquerda ${g("toque_e")}, ` +
    `movimentos das mãos: direita ${g("mmaos_d")}, esquerda ${g("mmaos_e")}, ` +
    `movimentos alternados rápidos: direita ${g("malt_d")}, esquerda ${g("malt_e")}, ` +
    `agilidade das pernas: direita ${g("agil_d")}, esquerda ${g("agil_e")}, ` +
    `levantar da cadeira ${g("levantar")}, postura ${g("postura")}, marcha ${g("marcha")}, estabilidade postural ${g("estab")}, bradicinesia corporal ${g("bradi")}. ` +
    dysText;

  let lastGroup = null;
  return (
    <div className="space-y-4">
      <ResultBar title="Pontuação total" value={`${total}`} suffix="/108" tone="teal" note={`${pct}% do máximo`} />
      <div className="space-y-2">
        {updrsItems.map((it) => {
          const showHeader = it.group && it.group !== lastGroup;
          lastGroup = it.group || null;
          return (
            <div key={it.key}>
              {showHeader && <div className="mt-3 mb-1 text-xs font-bold uppercase tracking-wide text-teal-700">{it.group}</div>}
              <ScoredItem label={it.label} bold={!it.group} value={g(it.key)} desc={it.desc} onChange={(v) => set(it.key, v)} />
            </div>
          );
        })}
      </div>
      <div className="mt-3 mb-1 text-xs font-bold uppercase tracking-wide text-amber-700">Discinesias (opcional)</div>
      <div className="space-y-2">
        {updrsDys.map((it) => (
          <ScoredItem key={it.key} label={it.label} bold value={g(it.key)} desc={it.desc} onChange={(v) => set(it.key, v)} />
        ))}
      </div>
      <CopyBlock text={text} ok={ok} onCopy={() => fire(text)} onReset={() => setS(init)} />
    </div>
  );
}

/* ================= CDR ================= */
const cdrBoxes = [
  { key: "mem", label: "Memória", primary: true, opts: [0, 0.5, 1, 2, 3],
    como: "Pergunte ao informante sobre esquecimentos recentes: repetir as mesmas perguntas, esquecer conversas, compromissos e onde guardou objetos. Compare com fatos antigos, que costumam resistir mais.",
    desc: [
    "Sem perda de memória ou esquecimento leve inconsistente",
    "Esquecimento leve e consistente; lembrança parcial dos eventos",
    "Perda moderada, mais marcada para fatos recentes; interfere nas atividades diárias",
    "Perda grave; retém só material muito aprendido; o novo se perde rápido",
    "Perda grave; restam apenas fragmentos"] },
  { key: "ori", label: "Orientação", opts: [0, 0.5, 1, 2, 3],
    como: "Verifique dia, mês, ano e horário aproximado, e pergunte ao informante se o paciente se perde — primeiro em lugares desconhecidos, depois em trajetos e ambientes familiares.",
    desc: [
    "Totalmente orientado",
    "Orientado, com leve dificuldade nas relações de tempo",
    "Dificuldade moderada com tempo; orientado ao local no exame",
    "Grave dificuldade com tempo; em geral desorientado no tempo, às vezes no espaço",
    "Orientado apenas quanto à própria pessoa"] },
  { key: "jul", label: "Julgamento e solução de problemas", opts: [0, 0.5, 1, 2, 3],
    como: "Explore o manejo de dinheiro e contas, como lida com imprevistos (um vazamento, um remédio que acabou) e a compreensão de semelhanças, diferenças e provérbios.",
    desc: [
    "Resolve bem os problemas do dia a dia; bom julgamento",
    "Leve prejuízo na solução de problemas, semelhanças e diferenças",
    "Dificuldade moderada; julgamento social geralmente mantido",
    "Grave prejuízo; julgamento social geralmente comprometido",
    "Incapaz de fazer julgamentos ou resolver problemas"] },
  { key: "com", label: "Relações comunitárias", opts: [0, 0.5, 1, 2, 3],
    como: "Pergunte sobre trabalho, compras, banco, dirigir e compromissos fora de casa — e se alguém de fora da família perceberia algo errado num encontro casual.",
    desc: [
    "Independente no trabalho, compras e finanças",
    "Leve dificuldade nessas atividades",
    "Sem independência, mas participa de algumas; normal à inspeção casual",
    "Sem independência fora de casa; aparenta bem para ser levado a atividades",
    "Sem independência; aparenta doente demais para sair de casa"] },
  { key: "lar", label: "Lar e passatempos", opts: [0, 0.5, 1, 2, 3],
    como: "Pergunte sobre tarefas domésticas, cozinhar, uso de aparelhos, leitura e hobbies: o que ainda faz sozinho, o que simplificou e o que abandonou.",
    desc: [
    "Vida no lar, hobbies e interesses bem mantidos",
    "Vida no lar e interesses levemente comprometidos",
    "Comprometimento leve mas definido; hobbies/tarefas difíceis abandonados",
    "Só tarefas simples preservadas; interesses muito restritos",
    "Nenhuma função significativa no lar"] },
  { key: "cui", label: "Cuidados pessoais", opts: [0, 1, 2, 3],
    como: "Verifique vestir-se, higiene, banho e alimentação: se precisa ser lembrado, se precisa de ajuda e se há incontinência. Único domínio sem a opção 0,5.",
    desc: [
    "Totalmente capaz de se cuidar",
    "Precisa ser estimulado",
    "Precisa de ajuda para vestir-se, higiene e cuidados pessoais",
    "Necessita muita ajuda; frequentemente incontinente"] },
];
function mode(arr, m) {
  const c = {}; arr.forEach((v) => (c[v] = (c[v] || 0) + 1));
  let best = arr[0], bc = 0;
  Object.keys(c).forEach((k) => { const v = parseFloat(k); if (c[k] > bc || (c[k] === bc && Math.abs(v - m) < Math.abs(best - m))) { best = v; bc = c[k]; } });
  return best;
}
function globalCDR(m, sec) {
  const cnt = (p) => sec.filter(p).length;
  if (m === 0) return cnt((x) => x >= 0.5) >= 2 ? 0.5 : 0;
  if (m === 0.5) return cnt((x) => x >= 1) >= 3 ? 1 : 0.5;
  if (cnt((x) => x === m) >= 3) return m;
  const gr = sec.filter((x) => x > m), le = sec.filter((x) => x < m);
  if (gr.length >= 3 && gr.length > le.length) return mode(gr, m);
  if (le.length >= 3 && le.length > gr.length) return mode(le, m);
  return m;
}
const cdrInterp = { 0: ["Sem demência", "teal"], 0.5: ["Demência questionável / CCL", "amber"], 1: ["Demência leve", "amber"], 2: ["Demência moderada", "red"], 3: ["Demência grave", "red"] };

function CDR() {
  const init = Object.fromEntries(cdrBoxes.map((b) => [b.key, 0]));
  const [s, setS] = useState(init);
  const [ok, fire] = useCopyOk();
  /* o CDR começa todo em 0, que é resultado válido — então marco quando o
     avaliador de fato pontuou, para não entrar no relatório sem ter sido aplicado */
  const [tocado, setTocado] = useState(false);
  const set = (k, v) => { setS((p) => ({ ...p, [k]: v })); setTocado(true); };
  const sec = ["ori", "jul", "com", "lar", "cui"].map((k) => s[k]);
  const global = globalCDR(s.mem, sec);
  const sob = cdrBoxes.reduce((a, b) => a + s[b.key], 0);
  const [label, tone] = cdrInterp[global] || ["—", "slate"];
  const text = `CDR (Clinical Dementia Rating): CDR Global ${dec(global)} — ${label}. Soma das caixas (CDR-SOB) ${dec(sob)}/18. ` +
    cdrBoxes.map((b) => `${minusc(b.label)} ${dec(s[b.key])}`).join(", ") + ".";

  usePublicar("cdr", !tocado ? null : { global, label, sob, dominios: cdrBoxes.map((b) => [b.label, s[b.key]]) });

  return (
    <>
    <div className="space-y-4 print:hidden">
      <div className="grid grid-cols-2 gap-3">
        <ResultBar title="CDR Global" value={dec(global)} tone={tone} note={label} compact />
        <ResultBar title="CDR-SOB" value={dec(sob)} suffix="/18" tone="slate" note="Soma das caixas" compact />
      </div>
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
        <p className="font-semibold text-slate-700 mb-1">Escala geral:</p>
        <p>0 — sem demência · 0,5 — questionável/CCL · 1 — leve · 2 — moderada · 3 — grave.</p>
      </div>
      <div className="rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs text-teal-900 space-y-1">
        <p className="font-semibold">Como aplicar</p>
        <p>Baseie-se na entrevista com o paciente <b>e com um informante confiável</b>, cada um em separado quando possível.</p>
        <p>Pontue cada domínio pela <b>mudança em relação ao nível prévio do próprio paciente</b>, não comparando com outras pessoas — e apenas o que for perda cognitiva: limitação por problema físico, visual ou motor não conta.</p>
        <p>Os seis domínios são pontuados de forma independente; a memória é a categoria primária no cálculo do CDR global.</p>
      </div>
      <div className="space-y-2">
        {cdrBoxes.map((b) => (
          <div key={b.key}>
            {b.primary && <div className="mb-1"><Badge>categoria primária</Badge></div>}
            <ScoredItem label={b.label} bold value={s[b.key]} options={b.opts} desc={b.desc} hint={b.como} onChange={(v) => set(b.key, v)} />
          </div>
        ))}
      </div>
      <p className="text-xs text-slate-400">CDR Global calculado pelo algoritmo da Washington University. Confira conforme seu julgamento clínico.</p>
      <CopyBlock text={text} ok={ok} onCopy={() => fire(text)} onReset={() => { setS(init); setTocado(false); }} />
      <BotaoImprimir />
    </div>

    {/* ficha para impressão / PDF */}
    <div className="hidden print:block text-black">
      <FichaCabecalho titulo="Escala CDR (Clinical Dementia Rating)"
        extra={<div><Campo rot="Escore final categórico" valor={`CDR ${dec(global)} — ${label}`} w="230px" /></div>} />
      <table className="w-full border-collapse text-[10px]">
        <thead>
          <tr>
            <th className="border border-black px-1 py-1 text-left w-36">Domínio</th>
            {[0, 0.5, 1, 2, 3].map((n) => (
              <th key={n} className="border border-black px-1 py-1 text-center">CDR {dec(n)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {cdrBoxes.map((b) => (
            <tr key={b.key}>
              <td className="border border-black px-1 py-1 font-bold align-middle">{b.label}</td>
              {[0, 0.5, 1, 2, 3].map((n) => {
                const i = b.opts.indexOf(n);
                const vazio = i === -1;
                const sel = s[b.key] === n;
                return (
                  <td key={n} className={"border border-black px-1 py-1 align-top " + (vazio ? "bg-neutral-200" : sel ? "bg-neutral-300 font-bold" : "")}>
                    {vazio ? "" : <><span className="mr-1">{sel ? "■" : "□"}</span>{b.desc[i]}</>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-[11px]">
        <b>CDR Global:</b> {dec(global)} — {label}. <b>Soma das caixas (CDR-SOB):</b> {dec(sob)}/18.
      </p>
      <p className="mt-1 text-[10px]">
        Pontuação por domínio: {cdrBoxes.map((b) => `${minusc(b.label)} ${dec(s[b.key])}`).join(", ")}.
        CDR global pelo algoritmo da Washington University.
      </p>
      <FichaRodape />
    </div>
    </>
  );
}

/* ================= MG-ADL ================= */
const mgadl = [
  { key: "fala", label: "Fala", desc: ["Normal", "Disartria/voz nasalada intermitente", "Constante, mas compreensível", "Difícil de entender"] },
  { key: "mast", label: "Mastigação", desc: ["Normal", "Fadiga com alimentos sólidos", "Fadiga com alimentos moles", "Necessita sonda alimentar"] },
  { key: "deglut", label: "Deglutição", desc: ["Normal", "Engasgos raros", "Engasgos frequentes / mudança de dieta", "Necessita sonda alimentar"] },
  { key: "resp", label: "Respiração", desc: ["Normal", "Dispneia aos esforços", "Dispneia em repouso", "Necessita ventilação assistida"] },
  { key: "higiene", label: "Higiene (pentear / escovar dentes)", desc: ["Normal", "Esforço aumentado, sem pausas", "Necessita de pausas para descanso", "Necessita de ajuda"] },
  { key: "levantar", label: "Levantar da cadeira", desc: ["Normal", "Leve dificuldade, sem apoio", "Apoio moderado nos braços", "Necessita de ajuda"] },
  { key: "diplopia", label: "Visão dupla (diplopia)", desc: ["Ausente", "Ocorre, mas não diária", "Diária, mas não constante", "Constante"] },
  { key: "ptose", label: "Ptose palpebral", desc: ["Ausente", "Ocorre, mas não diária", "Diária, mas não constante", "Constante"] },
];
function MGADL() {
  const init = Object.fromEntries(mgadl.map((d) => [d.key, 0]));
  const [s, setS] = useState(init);
  const [ok, fire] = useCopyOk();
  const set = (k, v) => setS((p) => ({ ...p, [k]: v }));
  const total = mgadl.reduce((a, d) => a + s[d.key], 0);
  const tone = total <= 3 ? "teal" : total <= 8 ? "amber" : "red";
  const text = `MG-ADL (Miastenia Gravis): ${total}/24. ` + mgadl.map((d) => `${minusc(d.label)} ${s[d.key]}`).join(", ") + ".";
  return (
    <div className="space-y-4">
      <ResultBar title="Pontuação total" value={`${total}`} suffix="/24" tone={tone} note="Maior = pior. Redução ≥ 2 pontos costuma ser clinicamente relevante." />
      <div className="space-y-2">
        {mgadl.map((d) => (
          <ScoredItem key={d.key} label={d.label} bold value={s[d.key]} options={[0, 1, 2, 3]} desc={d.desc} onChange={(v) => set(d.key, v)} />
        ))}
      </div>
      <CopyBlock text={text} ok={ok} onCopy={() => fire(text)} onReset={() => setS(init)} />
    </div>
  );
}

/* ================= ENXAQUECA (perfil + MIDAS + NRS + escore 4D) ================= */

/* Escala 4D — Pasqualetti et al., Cephalalgia 2025;45(12) (4D = Days, Drugs, Degree, Disability).
   Utilidades por dimensão (eq. 1.1–1.4), média invertida (eq. 2) e padronização 0–100 (eq. 3). */
const u4dMMD = (v) => { const m = Math.min(v, 28); return 68.48 - 11.52 * m + 0.582 * m ** 2 - 0.011 * m ** 3; };
const u4dMAM = (v) => 43.57 - 1.96 * Math.min(v, 60);
const u4dMID = (v) => 51.43 - 4.836 * Math.log(Math.min(v, 270) + 1) ** 2;
const u4dNRS = (v) => 28.85 - 11.33 * v + 1.916 * v ** 2 - 0.144 * v ** 3;
const fourDBands = [
  [5, "Nenhuma", "teal"], [20, "Muito leve", "teal"], [35, "Leve", "teal"],
  [50, "Moderada", "amber"], [65, "Grave", "amber"], [80, "Muito grave", "red"],
  [95, "Gravíssima", "red"], [Infinity, "Extrema", "red"],
];
function fourD(mmd, mams, midas, nrs) {
  const u = [u4dMMD(mmd), u4dMAM(mams), u4dMID(midas), u4dNRS(nrs)];
  const raw = -(u[0] + u[1] + u[2] + u[3]) / 4;
  const score = Math.max(0, Math.min(100, (100 * (raw + 48.1)) / 110.7));
  const [, label, tone] = fourDBands.find(([lim]) => score <= lim);
  return { u, score, label, tone };
}

const midasQs = [
  { k: "q1", label: "Dias de falta ao trabalho ou escola", hint: "nos últimos 3 meses" },
  { k: "q2", label: "Dias com produtividade ≥ 50% reduzida no trabalho/escola", hint: "nos últimos 3 meses — não contar os dias já citados acima" },
  { k: "q3", label: "Dias sem realizar tarefas domésticas", hint: "nos últimos 3 meses" },
  { k: "q4", label: "Dias com produtividade ≥ 50% reduzida nas tarefas domésticas", hint: "nos últimos 3 meses — não contar os dias já citados acima" },
  { k: "q5", label: "Dias perdidos em atividades familiares, sociais ou de lazer", hint: "nos últimos 3 meses" },
];

function Migraine() {
  const [p, setP] = useState({ cef: 0, enx: 0, med: 0, doses: 0 });
  const [m, setM] = useState({ q1: 0, q2: 0, q3: 0, q4: 0, q5: 0, a: 0, b: 0 });
  const [nrs, setNrs] = useState(0);
  const [prev, setPrev] = useState("");
  const [ok1, fire1] = useCopyOk();
  const [ok2, fire2] = useCopyOk();
  const [ok4, fire4] = useCopyOk();
  const setMv = (k, v) => setM((o) => ({ ...o, [k]: v }));
  const setPv = (k, v) => setP((o) => ({ ...o, [k]: v }));

  const score = m.q1 + m.q2 + m.q3 + m.q4 + m.q5;
  let grade, gl, gtone;
  if (score <= 5) { grade = "I"; gl = "incapacidade mínima ou nenhuma"; gtone = "teal"; }
  else if (score <= 10) { grade = "II"; gl = "incapacidade leve"; gtone = "amber"; }
  else if (score <= 20) { grade = "III"; gl = "incapacidade moderada"; gtone = "amber"; }
  else { grade = "IV"; gl = "incapacidade grave"; gtone = "red"; }
  const midasText = `MIDAS: ${score} pontos — Grau ${grade} (${gl}). Dias com dor de cabeça (últimos 3 meses): ${m.a}. Intensidade média da dor: ${m.b}/10.`;

  const chronic = p.cef >= 15 && p.enx >= 8;
  const moh = p.med >= 10;
  let profText = `Perfil mensal de cefaleia: ${p.cef} dia(s) de cefaleia/mês, ${p.enx} dia(s) com características de enxaqueca/mês, ${p.med} dia(s) de uso de medicação aguda/mês, ${p.doses} dose(s) de medicação aguda/mês.`;
  if (chronic) profText += " Frequência compatível com enxaqueca crônica.";
  if (moh) profText += " Atenção: possível uso excessivo de medicação.";

  /* escore 4D — alimentado pelos dados das seções abaixo */
  const d = fourD(p.enx, p.doses, score, nrs);
  const sc = dec(d.score.toFixed(1));
  const dims = [
    ["Dias de enxaqueca (MMD)", p.enx, "dias/mês", d.u[0]],
    ["Medicação aguda (MAM)", p.doses, "doses/mês", d.u[1]],
    ["Incapacidade (MIDAS)", score, "pts", d.u[2]],
    ["Dor na pior crise (NRS)", nrs, "/10", d.u[3]],
  ];
  const prevN = prev.trim() === "" ? NaN : parseFloat(prev.replace(",", "."));
  const delta = isNaN(prevN) ? null : d.score - Math.max(0, Math.min(100, prevN));
  const absD = delta === null ? 0 : Math.abs(delta);
  const mag = absD >= 12 ? "grande" : absD >= 7.5 ? "médio" : absD >= 3 ? "pequeno" : "não relevante";
  let fourDText = `Escore 4D de enxaqueca: ${sc}/100 — ${minusc(d.label)}. Dias de enxaqueca/mês ${p.enx}, doses de medicação aguda/mês ${p.doses}, MIDAS ${score}, intensidade da pior crise (NRS) ${nrs}/10.`;
  if (delta !== null) {
    const dir = delta < 0 ? "melhora" : delta > 0 ? "piora" : "sem variação";
    fourDText += ` Em relação à avaliação anterior (${prev.trim()}): ${dir} de ${dec(absD.toFixed(1))} ponto(s) — tamanho de efeito ${mag}.`;
  }

  return (
    <div className="space-y-5">
      {/* Escore 4D */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-teal-700">Escore 4D de enxaqueca</h2>
        <ResultBar title={`Escore 4D — ${d.label}`} value={sc} suffix="/100" tone={d.tone}
          note="Composto de dias, medicação, incapacidade e intensidade da dor" />
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="text-xs font-semibold text-slate-700 mb-2">Utilidade de cada dimensão</div>
          <div className="space-y-1">
            {dims.map(([l, v, un, uu]) => (
              <div key={l} className="flex items-baseline gap-2 text-xs">
                <span className="text-slate-600 flex-1 min-w-0">{l}</span>
                <span className="text-slate-400 whitespace-nowrap">{v} {un}</span>
                <span className={"font-semibold tabular-nums w-14 text-right " + (uu < 0 ? "text-red-600" : "text-teal-700")}>
                  {dec(uu.toFixed(1))}
                </span>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-400 mt-2">
            As três primeiras dimensões vêm das seções abaixo (perfil mensal e MIDAS). Utilidade positiva = melhor; negativa = pior.
          </p>
        </div>
        <div className="space-y-2">
          <NumRow label="Intensidade da dor na pior crise (NRS)" hint="0 a 10 — dimensão de dor do escore 4D" value={nrs} onChange={setNrs} max={10} suffix="/10" />
          <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
            <div className="min-w-0">
              <div className="text-sm text-slate-700">Escore 4D da avaliação anterior</div>
              <div className="text-xs text-slate-400">opcional — compara a resposta ao tratamento</div>
            </div>
            <input type="number" value={prev} min={0} max={100} placeholder="—" inputMode="decimal"
              onChange={(e) => setPrev(e.target.value)}
              className="w-20 text-center rounded-lg border border-slate-200 py-1.5 text-sm font-semibold text-slate-800 focus:border-teal-400 outline-none" />
          </div>
        </div>
        {delta !== null && (
          <div className={"rounded-xl border p-3 text-xs " + (delta < 0 ? "border-teal-200 bg-teal-50 text-teal-800" : delta > 0 ? "border-red-200 bg-red-50 text-red-800" : "border-slate-200 bg-slate-50 text-slate-600")}>
            <b>{delta < 0 ? "Melhora" : delta > 0 ? "Piora" : "Sem variação"}</b> de {dec(absD.toFixed(1))} ponto(s) — tamanho de efeito <b>{mag}</b>.
            <div className="mt-1 opacity-80">Referência (DP = 15): ≥ 3 pequeno · ≥ 7,5 médio · ≥ 12 grande.</div>
          </div>
        )}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
          <p className="mb-1"><b>Faixas:</b> 0–5 nenhuma · 5,1–20 muito leve · 20,1–35 leve · 35,1–50 moderada · 50,1–65 grave · 65,1–80 muito grave · 80,1–95 gravíssima · 95,1–100 extrema.</p>
          <p>Escala 4D (dias, medicação, dor, incapacidade) de Pasqualetti et al., <i>Cephalalgia</i> 2025. Os pesos vêm das preferências de pacientes e especialistas.</p>
        </div>
        <CopyBlock text={fourDText} ok={ok4} onCopy={() => fire4(fourDText)} onReset={() => { setNrs(0); setPrev(""); }} />
      </section>

      {/* Perfil mensal */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-teal-700">Perfil mensal de cefaleia</h2>
        <div className="grid grid-cols-4 gap-2">
          <ResultBar title="Cefaleia" value={`${p.cef}`} suffix="d" tone={p.cef >= 15 ? "amber" : "slate"} compact />
          <ResultBar title="Enxaqueca" value={`${p.enx}`} suffix="d" tone={p.enx >= 8 ? "amber" : "slate"} compact />
          <ResultBar title="Med. (dias)" value={`${p.med}`} suffix="d" tone={moh ? "red" : "slate"} compact />
          <ResultBar title="Med. (doses)" value={`${p.doses}`} tone="slate" compact />
        </div>
        <div className="space-y-2">
          <NumRow label="Dias de cefaleia por mês" value={p.cef} onChange={(v) => setPv("cef", v)} max={31} suffix="dias" />
          <NumRow label="Dias com características de enxaqueca/mês" hint="dimensão de dias do escore 4D (MMD)" value={p.enx} onChange={(v) => setPv("enx", v)} max={31} suffix="dias" />
          <NumRow label="Dias de uso de medicação aguda/mês" hint="para o critério de uso excessivo" value={p.med} onChange={(v) => setPv("med", v)} max={31} suffix="dias" />
          <NumRow label="Doses de medicação aguda por mês" hint="nº total de comprimidos/doses — dimensão de medicação do escore 4D (MAM)" value={p.doses} onChange={(v) => setPv("doses", v)} max={90} suffix="doses" />
        </div>
        {(chronic || moh) && (
          <div className="space-y-2">
            {chronic && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                <b>Enxaqueca crônica:</b> frequência compatível (≥ 15 dias de cefaleia/mês por &gt; 3 meses, sendo ≥ 8 com características de enxaqueca).
              </div>
            )}
            {moh && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                <b>Possível uso excessivo de medicação:</b> ≥ 10 dias/mês de triptanos, ergotamínicos, opioides ou combinações; ≥ 15 dias/mês para analgésicos simples.
              </div>
            )}
          </div>
        )}
        <CopyBlock text={profText} ok={ok2} onCopy={() => fire2(profText)} onReset={() => setP({ cef: 0, enx: 0, med: 0, doses: 0 })} />
      </section>

      {/* MIDAS */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-teal-700">MIDAS — incapacidade (últimos 3 meses)</h2>
        <ResultBar title={`MIDAS — Grau ${grade}`} value={`${score}`} suffix="pts" tone={gtone} note={gl} />
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
          <p className="mb-1"><b>Todas as perguntas se referem aos últimos 3 meses.</b> Informe o <b>total de dias</b> no período inteiro — não por semana nem por mês.</p>
          <p>Pontuação = soma dos dias das 5 perguntas. Graus: 0–5 (I, mínima) · 6–10 (II, leve) · 11–20 (III, moderada) · ≥ 21 (IV, grave).</p>
        </div>
        <div className="space-y-2">
          {midasQs.map((q) => (
            <NumRow key={q.k} label={q.label} hint={q.hint} value={m[q.k]} onChange={(v) => setMv(q.k, v)} max={92} suffix="dias" />
          ))}
        </div>
        <div className="mt-1 mb-1 text-xs font-bold uppercase tracking-wide text-slate-500">Informações adicionais (não pontuam)</div>
        <div className="space-y-2">
          <NumRow label="Dias com dor de cabeça (3 meses)" value={m.a} onChange={(v) => setMv("a", v)} max={92} suffix="dias" />
          <NumRow label="Intensidade média da dor" hint="0 a 10 — item informativo do MIDAS, não entra no escore 4D" value={m.b} onChange={(v) => setMv("b", v)} max={10} suffix="/10" />
        </div>
        <CopyBlock text={midasText} ok={ok1} onCopy={() => fire1(midasText)} onReset={() => setM({ q1: 0, q2: 0, q3: 0, q4: 0, q5: 0, a: 0, b: 0 })} />
      </section>
    </div>
  );
}

/* ================= PHQ-9 (depressão) ================= */
const freqDesc = ["Nenhuma vez", "Vários dias", "Mais da metade dos dias", "Quase todos os dias"];
const phq9Items = [
  "Pouco interesse ou prazer em fazer as coisas",
  "Sentir-se para baixo, deprimido ou sem perspectiva",
  "Dificuldade para pegar no sono, permanecer dormindo ou dormir demais",
  "Sentir-se cansado ou com pouca energia",
  "Falta de apetite ou comer demais",
  "Sentir-se mal consigo mesmo — ou achar que é um fracasso ou que decepcionou sua família/você mesmo",
  "Dificuldade de concentração (ex.: ler ou ver TV)",
  "Lentidão para se mover ou falar (perceptível) — ou o oposto, muito agitado/inquieto",
  "Pensar que seria melhor estar morto ou em se ferir de alguma maneira",
];
function phq9Severity(t) {
  if (t <= 4) return ["Mínima", "teal"];
  if (t <= 9) return ["Leve", "amber"];
  if (t <= 14) return ["Moderada", "amber"];
  if (t <= 19) return ["Moderadamente grave", "red"];
  return ["Grave", "red"];
}
function PHQ9() {
  const [s, setS] = useState(Array(9).fill(0));
  const [ok, fire] = useCopyOk();
  const set = (i, v) => setS((p) => p.map((x, j) => (j === i ? v : x)));
  const total = s.reduce((a, b) => a + b, 0);
  const [sev, tone] = phq9Severity(total);
  const q9 = s[8] > 0;
  const text = `PHQ-9 (depressão): ${total}/27 — gravidade ${minusc(sev)}. Item 9 (ideação): ${s[8]}.`;
  return (
    <div className="space-y-4">
      <ResultBar title="Pontuação" value={`${total}`} suffix="/27" tone={tone} note={`Depressão — gravidade ${minusc(sev)}`} />
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
        <p>Nas últimas 2 semanas, com que frequência cada problema o(a) incomodou? Faixas: 0–4 mínima · 5–9 leve · 10–14 moderada · 15–19 moderadamente grave · 20–27 grave.</p>
      </div>
      {q9 && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex gap-2">
          <AlertTriangle size={16} className="shrink-0 mt-0.5" />
          <span>Item 9 pontuado (pensamentos de morte/autoagressão). Recomenda-se avaliação direta do risco de suicídio.</span>
        </div>
      )}
      <div className="space-y-2">
        {phq9Items.map((it, i) => (
          <ScoredItem key={i} label={`${i + 1}. ${it}`} bold value={s[i]} options={[0, 1, 2, 3]} desc={freqDesc} onChange={(v) => set(i, v)} />
        ))}
      </div>
      <CopyBlock text={text} ok={ok} onCopy={() => fire(text)} onReset={() => setS(Array(9).fill(0))} />
    </div>
  );
}

/* ================= GAD-7 (ansiedade) ================= */
const gad7Items = [
  "Sentir-se nervoso, ansioso ou muito tenso",
  "Não conseguir parar ou controlar as preocupações",
  "Preocupar-se demais com diversas coisas",
  "Dificuldade para relaxar",
  "Ficar tão agitado que se torna difícil permanecer parado",
  "Ficar facilmente aborrecido ou irritado",
  "Sentir medo como se algo terrível fosse acontecer",
];
function gad7Severity(t) {
  if (t <= 4) return ["Mínima", "teal"];
  if (t <= 9) return ["Leve", "amber"];
  if (t <= 14) return ["Moderada", "amber"];
  return ["Grave", "red"];
}
function GAD7() {
  const [s, setS] = useState(Array(7).fill(0));
  const [ok, fire] = useCopyOk();
  const set = (i, v) => setS((p) => p.map((x, j) => (j === i ? v : x)));
  const total = s.reduce((a, b) => a + b, 0);
  const [sev, tone] = gad7Severity(total);
  const text = `GAD-7 (ansiedade): ${total}/21 — gravidade ${minusc(sev)}.`;
  return (
    <div className="space-y-4">
      <ResultBar title="Pontuação" value={`${total}`} suffix="/21" tone={tone} note={`Ansiedade — gravidade ${minusc(sev)}`} />
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
        <p>Nas últimas 2 semanas, com que frequência cada problema o(a) incomodou? Faixas: 0–4 mínima · 5–9 leve · 10–14 moderada · 15–21 grave.</p>
      </div>
      <div className="space-y-2">
        {gad7Items.map((it, i) => (
          <ScoredItem key={i} label={`${i + 1}. ${it}`} bold value={s[i]} options={[0, 1, 2, 3]} desc={freqDesc} onChange={(v) => set(i, v)} />
        ))}
      </div>
      <CopyBlock text={text} ok={ok} onCopy={() => fire(text)} onReset={() => setS(Array(7).fill(0))} />
    </div>
  );
}

/* ================= GDS-15 (depressão geriátrica) ================= */
/* pointWhen = resposta que pontua (1 ponto) */
const gds15 = [
  { q: "Está basicamente satisfeito(a) com sua vida?", pointWhen: "nao" },
  { q: "Abandonou muitas de suas atividades e interesses?", pointWhen: "sim" },
  { q: "Sente que sua vida está vazia?", pointWhen: "sim" },
  { q: "Sente-se frequentemente entediado(a)?", pointWhen: "sim" },
  { q: "Está de bom humor na maior parte do tempo?", pointWhen: "nao" },
  { q: "Tem medo de que algo ruim lhe aconteça?", pointWhen: "sim" },
  { q: "Sente-se feliz na maior parte do tempo?", pointWhen: "nao" },
  { q: "Sente-se frequentemente desamparado(a)?", pointWhen: "sim" },
  { q: "Prefere ficar em casa a sair e fazer coisas novas?", pointWhen: "sim" },
  { q: "Acha que tem mais problemas de memória que a maioria?", pointWhen: "sim" },
  { q: "Acha maravilhoso estar vivo(a)?", pointWhen: "nao" },
  { q: "Sente-se inútil do jeito que está agora?", pointWhen: "sim" },
  { q: "Sente-se cheio(a) de energia?", pointWhen: "nao" },
  { q: "Sente que sua situação é sem esperança?", pointWhen: "sim" },
  { q: "Acha que a maioria das pessoas está melhor que você?", pointWhen: "sim" },
];
function GDS15() {
  const [ans, setAns] = useState({}); // i -> 'sim' | 'nao'
  const [ok, fire] = useCopyOk();
  const set = (i, v) => setAns((p) => ({ ...p, [i]: v }));
  const total = gds15.reduce((a, it, i) => a + (ans[i] === it.pointWhen ? 1 : 0), 0);
  const answered = Object.keys(ans).length;
  let sev, tone;
  if (total <= 4) { sev = "Sem depressão"; tone = "teal"; }
  else if (total <= 9) { sev = "Depressão leve a moderada"; tone = "amber"; }
  else { sev = "Depressão grave"; tone = "red"; }
  const text = `GDS-15 (escala de depressão geriátrica): ${total}/15 — ${minusc(sev)}.`;
  return (
    <div className="space-y-4">
      <ResultBar title="Pontuação" value={`${total}`} suffix="/15" tone={tone} note={sev} />
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
        <p>Como o(a) idoso(a) tem se sentido na última semana. Faixas: 0–4 sem depressão · 5–9 leve a moderada · 10–15 grave. {answered < 15 && <b>{15 - answered} pergunta(s) sem resposta.</b>}</p>
      </div>
      <div className="space-y-2">
        {gds15.map((it, i) => {
          const v = ans[i];
          return (
            <div key={i} className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="text-sm text-slate-700 mb-2">{i + 1}. {it.q}</div>
              <div className="flex gap-2">
                {["sim", "nao"].map((opt) => {
                  const sel = v === opt;
                  return (
                    <button key={opt} onClick={() => set(i, opt)}
                      className={"px-4 py-1.5 rounded-lg text-sm font-semibold border transition-colors " +
                        (sel ? "bg-teal-600 border-teal-600 text-white" : "bg-white border-slate-200 text-slate-600 hover:border-teal-400")}>
                      {opt === "sim" ? "Sim" : "Não"}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <CopyBlock text={text} ok={ok} onCopy={() => fire(text)} onReset={() => setAns({})} />
    </div>
  );
}

/* ================= FIBROMIALGIA (FiRST + critérios ACR 2016) ================= */

/* FiRST — Perrot, Bouhassira & Fermanian, Pain 2010;150:250-6.
   Tradução livre dos 6 itens originais; a versão brasileira validada
   (Jesus et al., Adv Rheumatol 2022) não publica o texto dos itens. */
const firstItems = [
  "Sinto dor por todo o corpo.",
  "Minha dor vem acompanhada de uma fadiga geral contínua e muito desagradável.",
  "Minha dor é como queimação, choques elétricos ou cãibras.",
  "Minha dor vem acompanhada de outras sensações incomuns pelo corpo, como formigamento, agulhadas ou adormecimento.",
  "Minha dor vem acompanhada de outros problemas de saúde, como problemas digestivos, problemas urinários, dores de cabeça ou pernas inquietas.",
  "Minha dor tem impacto importante na minha vida, em especial no sono e na capacidade de concentração, e me deixa mais lento(a) de modo geral.",
];

/* Critérios ACR 2016 (revisão dos critérios 2010/2011) — Wolfe et al., Semin Arthritis Rheum 2016;46:319-29.
   Sítios em itálico no original (mandíbulas, tórax, abdome) contam no WPI mas não na contagem de regiões. */
const wpiRegions = [
  { key: "r1", short: "Sup. E", label: "Região superior esquerda (1)", sites: [["Mandíbula E", true], ["Cintura escapular E", false], ["Braço E", false], ["Antebraço E", false]] },
  { key: "r2", short: "Sup. D", label: "Região superior direita (2)", sites: [["Mandíbula D", true], ["Cintura escapular D", false], ["Braço D", false], ["Antebraço D", false]] },
  { key: "r3", short: "Inf. E", label: "Região inferior esquerda (3)", sites: [["Quadril E (glúteo/trocânter)", false], ["Coxa E", false], ["Perna E", false]] },
  { key: "r4", short: "Inf. D", label: "Região inferior direita (4)", sites: [["Quadril D (glúteo/trocânter)", false], ["Coxa D", false], ["Perna D", false]] },
  { key: "r5", short: "Axial", label: "Região axial (5)", sites: [["Pescoço", false], ["Dorso superior", false], ["Dorso inferior (lombar)", false], ["Tórax", true], ["Abdome", true]] },
];

/* ---- mapa corporal clicável do WPI ----
   Lados são sempre os do PACIENTE: na vista de frente, o lado direito (D)
   fica à esquerda de quem olha; nas costas, o inverso.
   excl = sítio que conta no WPI mas não na contagem de regiões. */
const ZONES_FRONT = [
  { id: "r2-0", lab: "Mandíbula D", excl: true, d: "M81,38 L100,38 L100,58 Q87,56 81,47 Z" },
  { id: "r1-0", lab: "Mandíbula E", excl: true, d: "M119,38 L100,38 L100,58 Q113,56 119,47 Z" },
  { id: "r5-0", lab: "Pescoço", r: [90, 52, 20, 16, 4] },
  { id: "r2-1", lab: "Cintura escapular D", d: "M50,72 Q64,64 80,70 L80,100 L54,100 Q46,86 50,72 Z" },
  { id: "r1-1", lab: "Cintura escapular E", d: "M150,72 Q136,64 120,70 L120,100 L146,100 Q154,86 150,72 Z" },
  { id: "r5-3", lab: "Tórax", excl: true, torso: true, d: "M80,70 L120,70 L120,124 L80,124 Z" },
  { id: "r5-4", lab: "Abdome", excl: true, torso: true, d: "M80,124 L120,124 L118,172 L82,172 Z" },
  { id: "r2-2", lab: "Braço D", r: [44, 102, 28, 52, 13] },
  { id: "r1-2", lab: "Braço E", r: [128, 102, 28, 52, 13] },
  { id: "r2-3", lab: "Antebraço D", r: [42, 157, 26, 50, 12] },
  { id: "r1-3", lab: "Antebraço E", r: [132, 157, 26, 50, 12] },
  { id: "r4-0", lab: "Quadril D", d: "M82,172 L100,172 L100,208 L78,208 Q75,188 82,172 Z" },
  { id: "r3-0", lab: "Quadril E", d: "M118,172 L100,172 L100,208 L122,208 Q125,188 118,172 Z" },
  { id: "r4-1", lab: "Coxa D", r: [77, 210, 22, 70, 11] },
  { id: "r3-1", lab: "Coxa E", r: [101, 210, 22, 70, 11] },
  { id: "r4-2", lab: "Perna D", r: [79, 282, 19, 78, 9] },
  { id: "r3-2", lab: "Perna E", r: [102, 282, 19, 78, 9] },
];
const ZONES_BACK = [
  { id: "r5-1", lab: "Dorso superior", d: "M80,70 L120,70 L120,124 L80,124 Z" },
  { id: "r5-2", lab: "Dorso inferior (lombar)", d: "M80,124 L120,124 L118,172 L82,172 Z" },
];
/* partes não clicáveis, só para dar forma ao corpo */
const SIL = [
  [100, 30, 22, 25], [55, 215, 11, 12], [145, 215, 11, 12], [88, 366, 11, 8], [112, 366, 11, 8],
];

function shapeOf(z, props) {
  if (z.e) return <ellipse cx={z.e[0]} cy={z.e[1]} rx={z.e[2]} ry={z.e[3]} {...props} />;
  return z.d ? <path d={z.d} {...props} /> : <rect x={z.r[0]} y={z.r[1]} width={z.r[2]} height={z.r[3]} rx={z.r[4]} {...props} />;
}
const inert = { fill: "#f1f5f9", stroke: "#e2e8f0", strokeWidth: 1.2 };

function BodyFig({ caption, zones, extraInert = [], sites, toggle, width, sideLeft, sideRight, paint }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-2">
      <div className="text-xs font-semibold text-slate-600 text-center mb-1">{caption}</div>
      <svg viewBox="0 0 200 380" className={"w-full h-auto mx-auto " + width} role="img" aria-label={`Mapa corporal — ${caption}`}>
        {SIL.map(([cx, cy, rx, ry], i) => <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} {...inert} />)}
        {extraInert.map((z) => <g key={z.id}>{shapeOf(z, inert)}</g>)}
        {zones.map((z) => {
          /* paint deixa cada zona com a cor do achado a que pertence; sem ele,
             é o comportamento antigo de marcado/não marcado */
          const c = paint ? paint(z.id) : sites[z.id] ? { fill: "#0d9488", stroke: "#0f766e" } : null;
          return (
            <g key={z.id} onClick={() => toggle(z.id)} className="cursor-pointer">
              <title>{z.lab}</title>
              {shapeOf(z, {
                fill: c ? c.fill : "#e2e8f0",
                stroke: c ? c.stroke : "#94a3b8",
                strokeWidth: 1.2,
                strokeDasharray: z.excl ? "3 2" : undefined,
              })}
            </g>
          );
        })}
        <text x="14" y="96" fontSize="13" fontWeight="700" fill="#94a3b8">{sideLeft}</text>
        <text x="178" y="96" fontSize="13" fontWeight="700" fill="#94a3b8">{sideRight}</text>
      </svg>
    </div>
  );
}

function BodyMap({ sites, toggle }) {
  return (
    <div className="grid grid-cols-3 gap-2 items-start">
      <div className="col-span-2">
        <BodyFig caption="Frente" zones={ZONES_FRONT} sites={sites} toggle={toggle}
          width="max-w-[240px]" sideLeft="D" sideRight="E" />
      </div>
      <BodyFig caption="Costas" zones={ZONES_BACK} extraInert={ZONES_FRONT.filter((z) => !z.torso)}
        sites={sites} toggle={toggle} width="max-w-[130px]" sideLeft="E" sideRight="D" />
    </div>
  );
}
const sssAnchors = [
  "Sem problema",
  "Leve: discreto ou intermitente",
  "Moderado: problema considerável, frequentemente presente",
  "Grave: contínuo, intenso, perturba a vida",
];
const sssMain = [
  { key: "fad", label: "Fadiga" },
  { key: "sono", label: "Acordar cansado (sono não restaurador)" },
  { key: "cog", label: "Sintomas cognitivos" },
];
const sssExtra = [
  { key: "cef", label: "Dor de cabeça" },
  { key: "abd", label: "Dor ou cólica no baixo ventre" },
  { key: "dep", label: "Depressão" },
];
const psdBands = [[3, "Nenhum"], [7, "Leve"], [11, "Moderado"], [19, "Grave"], [Infinity, "Muito grave"]];

function Fibro() {
  const [fi, setFi] = useState({});
  const [sites, setSites] = useState({});
  const [sss, setSss] = useState({ fad: 0, sono: 0, cog: 0 });
  const [extra, setExtra] = useState({});
  const [tres, setTres] = useState(false);
  const [modo, setModo] = useState("mapa");
  const [okF, fireF] = useCopyOk();
  const [okA, fireA] = useCopyOk();
  const toggleSite = (k) => setSites((p) => ({ ...p, [k]: !p[k] }));

  /* FiRST */
  const firstScore = firstItems.reduce((a, _, i) => a + (fi[i] ? 1 : 0), 0);
  const firstPos = firstScore >= 5;
  const firstNums = firstItems.map((_, i) => (fi[i] ? i + 1 : null)).filter(Boolean);
  const firstText = `FiRST (triagem de fibromialgia): ${firstScore}/6 — triagem ${firstPos ? "positiva" : "negativa"} (ponto de corte ≥ 5). ` +
    `Itens positivos: ${firstNums.length ? firstNums.join(", ") : "nenhum"}.`;

  /* ACR 2016 */
  const wpi = wpiRegions.reduce((a, r) => a + r.sites.filter((_, i) => sites[`${r.key}-${i}`]).length, 0);
  const regions = wpiRegions.filter((r) => r.sites.some((s, i) => !s[1] && sites[`${r.key}-${i}`])).length;
  const sssScore = sss.fad + sss.sono + sss.cog + sssExtra.reduce((a, e) => a + (extra[e.key] ? 1 : 0), 0);
  const c1 = (wpi >= 7 && sssScore >= 5) || (wpi >= 4 && wpi <= 6 && sssScore >= 9);
  const c2 = regions >= 4;
  const met = c1 && c2 && tres;
  const psd = wpi + sssScore;
  const psdLabel = psdBands.find(([lim]) => psd <= lim)[1];
  const acrText = `Critérios ACR 2016 para fibromialgia: ${met ? "preenchidos" : "não preenchidos"}. ` +
    `WPI ${wpi}/19, SSS ${sssScore}/12, ${regions}/5 regiões com dor, sintomas por ≥ 3 meses: ${tres ? "sim" : "não"}. ` +
    `Critério 1 (WPI ≥ 7 e SSS ≥ 5, ou WPI 4–6 e SSS ≥ 9): ${c1 ? "sim" : "não"}; critério 2 (dor em 4 de 5 regiões): ${c2 ? "sim" : "não"}. ` +
    `Escore de distresse polissintomático (WPI + SSS): ${psd}/31 — ${minusc(psdLabel)}.`;

  return (
    <div className="space-y-5">
      {/* FiRST */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-teal-700">FiRST — triagem rápida</h2>
        <ResultBar title={firstPos ? "Triagem positiva" : "Triagem negativa"} value={`${firstScore}`} suffix="/6"
          tone={firstPos ? "amber" : "teal"} note={firstPos ? "≥ 5: fibromialgia provável — confirmar com os critérios ACR" : "Abaixo do corte de 5"} />
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
          <p className="mb-1">Marque cada afirmação com que o paciente concorda. Cada "sim" vale 1 ponto; <b>≥ 5 indica fibromialgia provável</b>.</p>
          <p>Destinado a quem já tem dor crônica difusa. É <b>triagem, não diagnóstico</b> (sensibilidade 90,5% e especificidade 85,7% no estudo original; 92,3% e 61,6% na versão brasileira online).</p>
        </div>
        <div className="space-y-2">
          {firstItems.map((it, i) => (
            <CheckChip key={i} checked={!!fi[i]} onToggle={() => setFi((p) => ({ ...p, [i]: !p[i] }))}>{it}</CheckChip>
          ))}
        </div>
        <CopyBlock text={firstText} ok={okF} onCopy={() => fireF(firstText)} onReset={() => setFi({})} />
      </section>

      {/* ACR 2016 */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-teal-700">Critérios ACR 2016 — diagnóstico</h2>
        <div className={"rounded-2xl p-4 text-white shadow-sm bg-gradient-to-br " + (met ? "from-amber-500 to-amber-600" : "from-slate-500 to-slate-600")}>
          <div className="text-xs uppercase tracking-wide opacity-80">Critérios ACR 2016</div>
          <div className="text-xl font-bold leading-tight">{met ? "Critérios preenchidos" : "Critérios não preenchidos"}</div>
          <div className="text-xs opacity-90 mt-1.5 space-y-0.5">
            <div>{c1 ? "✓" : "✗"} 1. WPI ≥ 7 e SSS ≥ 5, ou WPI 4–6 e SSS ≥ 9</div>
            <div>{c2 ? "✓" : "✗"} 2. Dor generalizada: 4 de 5 regiões</div>
            <div>{tres ? "✓" : "✗"} 3. Sintomas presentes por ≥ 3 meses</div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <ResultBar title="WPI" value={`${wpi}`} suffix="/19" tone="slate" compact />
          <ResultBar title="SSS" value={`${sssScore}`} suffix="/12" tone="slate" compact />
          <ResultBar title="Regiões" value={`${regions}`} suffix="/5" tone={c2 ? "amber" : "slate"} compact />
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
          O diagnóstico é válido <b>independentemente de outros diagnósticos</b> — não é preciso excluir outras condições que expliquem os sintomas. Tanto o WPI como o SSS se referem à <b>última semana</b>.
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <div className="text-xs font-bold uppercase tracking-wide text-slate-500">Índice de dor generalizada (WPI)</div>
            <div className="flex gap-1">
              {[["mapa", "Mapa"], ["lista", "Lista"]].map(([k, lb]) => (
                <button key={k} onClick={() => setModo(k)}
                  className={"px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors " +
                    (modo === k ? "bg-teal-600 border-teal-600 text-white" : "bg-white border-slate-200 text-slate-500 hover:border-teal-300")}>
                  {lb}
                </button>
              ))}
            </div>
          </div>
          <p className="text-xs text-slate-400 mb-2">Na última semana, onde houve dor? Toque em cada parte com dor.</p>

          {modo === "mapa" ? (
            <div className="space-y-2">
              <BodyMap sites={sites} toggle={toggleSite} />
              <p className="text-[11px] text-slate-400">
                <b>D</b> = direita do paciente, <b>E</b> = esquerda (já invertidas na vista de costas).
                O contorno tracejado marca mandíbulas, tórax e abdome, que contam no WPI mas não na contagem de regiões.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {wpiRegions.map((r) => {
                const n = r.sites.filter((_, i) => sites[`${r.key}-${i}`]).length;
                const counts = r.sites.some((s, i) => !s[1] && sites[`${r.key}-${i}`]);
                return (
                  <div key={r.key} className="rounded-xl border border-slate-200 bg-white p-3">
                    <div className="flex items-center justify-between mb-2 gap-2">
                      <span className="font-semibold text-slate-800 text-sm">{r.label}</span>
                      <Badge tone={counts ? "teal" : "slate"}>{n}/{r.sites.length}{counts ? " · conta" : ""}</Badge>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {r.sites.map(([label, excl], i) => (
                        <CheckChip key={i} checked={!!sites[`${r.key}-${i}`]} onToggle={() => toggleSite(`${r.key}-${i}`)}>
                          {label}{excl ? " *" : ""}
                        </CheckChip>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-5 gap-1.5 mt-2">
            {wpiRegions.map((r) => {
              const n = r.sites.filter((_, i) => sites[`${r.key}-${i}`]).length;
              const counts = r.sites.some((s, i) => !s[1] && sites[`${r.key}-${i}`]);
              return (
                <div key={r.key} className={"rounded-lg border px-1 py-1.5 text-center " + (counts ? "border-teal-300 bg-teal-50" : "border-slate-200 bg-white")}>
                  <div className="text-[10px] leading-tight text-slate-500">{r.short}</div>
                  <div className={"text-sm font-bold leading-tight " + (counts ? "text-teal-700" : "text-slate-400")}>{n}</div>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Sítios marcados por região · destacadas são as que contam para o critério de 4 de 5 regiões.</p>
        </div>

        <div>
          <div className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-500">Escala de gravidade de sintomas (SSS)</div>
          <p className="text-xs text-slate-400 mb-2">Gravidade na última semana, de 0 a 3.</p>
          <div className="space-y-2">
            {sssMain.map((s) => (
              <ScoredItem key={s.key} label={s.label} bold value={sss[s.key]} options={[0, 1, 2, 3]} desc={sssAnchors}
                onChange={(v) => setSss((p) => ({ ...p, [s.key]: v }))} />
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-2 mb-2">Na última semana, foi incomodado por algum destes? (1 ponto cada)</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {sssExtra.map((e) => (
              <CheckChip key={e.key} checked={!!extra[e.key]} onToggle={() => setExtra((p) => ({ ...p, [e.key]: !p[e.key] }))}>
                {e.label}
              </CheckChip>
            ))}
          </div>
        </div>

        <CheckChip checked={tres} onToggle={() => setTres((t) => !t)}>
          Sintomas presentes em nível semelhante por pelo menos 3 meses
        </CheckChip>

        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-800">Distresse polissintomático (WPI + SSS)</div>
              <div className="text-xs text-slate-400">Escala de gravidade — não faz parte dos critérios diagnósticos</div>
            </div>
            <Badge>{psd}/31 · {psdLabel}</Badge>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">Faixas: 0–3 nenhum · 4–7 leve · 8–11 moderado · 12–19 grave · 20–31 muito grave.</p>
        </div>

        <CopyBlock text={acrText} ok={okA} onCopy={() => fireA(acrText)}
          onReset={() => { setSites({}); setSss({ fad: 0, sono: 0, cog: 0 }); setExtra({}); setTres(false); }} />
      </section>
    </div>
  );
}

/* ================= BBRC — Bateria Breve de Rastreio Cognitivo =================
   Nitrini et al.; pontos de corte conforme a recomendação da Academia Brasileira
   de Neurologia (Smid et al., Dement Neuropsychol 2022;16(3 Supl 1):1-17).
   As pranchas de figuras são material à parte — o app registra e interpreta os escores. */
const bbrcEsc = [
  { lab: "Analfabeto (0 anos)", flu: 8 },
  { lab: "1 a 7 anos", flu: 11 },
  { lab: "8 anos ou mais", flu: 12 },
];
const n0a10 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
/* checklist objetivo de 5 itens — 1 ponto cada */
const relogioItens = [
  "Desenhou e fechou o círculo",
  "Colocou todos os números",
  "Números com distribuição visuoespacial correta",
  "Colocou os dois ponteiros (hora menor, minutos maior)",
  "Marcou a hora corretamente",
];
const shulman = [
  "Não representou o relógio",
  "Representação gravemente desorganizada",
  "Prejuízo relevante na organização visuoespacial",
  "Relógio reconhecível, mas horário incorreto",
  "Erro mínimo, sem perda importante da representação",
  "Perfeito: mostrador, números e horário corretos",
];
/* figuras da prancha oficial, na ordem em que aparecem */
const bbrcFigs = ["Sapato", "Casa", "Pente", "Chave", "Avião", "Balde", "Tartaruga", "Livro", "Colher", "Árvore"];
const bbrcFases = [
  { k: "inc", abbr: "Inc.", lab: "Memória incidental", cut: 4,
    hint: "Esconda a prancha e pergunte: “Que figuras eu lhe mostrei?”. Até 60 s. Não avise antes que terá de memorizar." },
  { k: "ime", abbr: "Imed.", lab: "Memória imediata", cut: 6,
    hint: "Mostre a prancha por 30 s: “olhe bem e procure memorizar”. Esconda e pergunte de novo." },
  { k: "apr", abbr: "Apr.", lab: "Aprendizado", cut: 6,
    hint: "Repita a apresentação por 30 s, esconda e pergunte mais uma vez." },
  { k: "tar", abbr: "5 min", lab: "Memória tardia", cut: 5,
    hint: "Após o intervalo de 5 minutos: “Quais figuras eu lhe mostrei há 5 minutos?”. Não reapresente a prancha." },
  { k: "rec", abbr: "Rec.", lab: "Reconhecimento", cut: 7,
    hint: "Mostre a prancha de 20 figuras e pergunte quais já tinham sido mostradas. Registre as intrusões abaixo." },
];

/* Lê o padrão dos achados: eixo predominante, armazenamento x recuperação e curva de aprendizado. */
function bbrcInterp({ perc, nom, inc, ime, apr, tar, rec, flu, fluCut, rel, alterados, faltam }) {
  const alt = (v, c) => v !== null && v <= c;
  const incA = alt(inc, 4), imeA = alt(ime, 6), aprA = alt(apr, 6), tarA = alt(tar, 5), recA = alt(rec, 7);
  const fluA = alt(flu, fluCut), relA = alt(rel, 2);
  const memV = [inc, ime, apr, tar, rec].filter((v) => v !== null).length;
  const memA = [incA, imeA, aprA, tarA, recA].filter(Boolean).length;
  const exeV = [flu, rel].filter((v) => v !== null).length;
  const exeA = [fluA, relA].filter(Boolean).length;
  const f = [];

  if (memV === 0 && exeV === 0) return ["Nenhum subteste aplicado ainda."];

  /* resultado geral */
  if (alterados === 0 && faltam === 0)
    f.push("Nenhum dos sete subtestes ficou no ponto de corte ou abaixo dele: desempenho dentro do esperado para a escolaridade informada.");
  else if (alterados === 0)
    f.push(`Nenhum subteste aplicado ficou alterado até aqui, mas ${faltam} ainda não foi aplicado.`);
  else
    f.push(`${alterados} de 7 subtestes alterados${faltam ? `, com ${faltam} ainda por aplicar` : ""} — ` +
      `${alterados <= 2 ? "achado que sugere possível comprometimento cognitivo leve" : "achado sugestivo de comprometimento cognitivo significativo"}.`);

  /* eixo predominante */
  if (memA > 0 && exeA === 0 && exeV > 0)
    f.push("As alterações concentram-se na memória de figuras, com fluência verbal e desenho do relógio dentro do esperado.");
  else if (exeA > 0 && memA === 0 && memV > 0)
    f.push("As alterações concentram-se nas tarefas de interferência (fluência verbal e/ou relógio), com a memória de figuras preservada — padrão que aponta mais para disfunção executiva ou de linguagem do que para déficit amnéstico.");
  else if (memA > 0 && exeA > 0) {
    const pm = memA / memV, pe = exeA / exeV;
    if (pm > pe) f.push("Há alteração nos dois eixos, com predomínio na memória de figuras.");
    else if (pe > pm) f.push("Há alteração nos dois eixos, com predomínio nas tarefas de fluência e relógio.");
    else f.push("As alterações distribuem-se de forma semelhante entre memória e tarefas de interferência, sugerindo comprometimento mais difuso.");
  }

  /* armazenamento x recuperação — a leitura mais útil da bateria */
  if (tar !== null && rec !== null) {
    if (tarA && recA)
      f.push("Evocação tardia e reconhecimento alterados: o padrão aponta para falha de armazenamento/consolidação, que costuma acompanhar perfil amnéstico.");
    else if (tarA && !recA)
      f.push("Evocação tardia alterada com reconhecimento preservado: o material chegou a ser armazenado e a falha está na recuperação espontânea — mais frequente em disfunção executiva ou subcortical do que em perfil amnéstico típico.");
    else if (!tarA && recA)
      f.push("Reconhecimento alterado apesar de evocação tardia preservada: combinação incomum, que vale conferir quanto às intrusões e à aplicação.");
    else
      f.push("Evocação tardia e reconhecimento dentro do esperado.");
  }

  /* curva de aprendizado */
  if (inc !== null && ime !== null && apr !== null) {
    const ganho = apr - inc;
    if (ganho >= 2) f.push(`Curva de aprendizado ascendente (${inc} → ${ime} → ${apr}), com ganho de ${ganho} figura(s) da evocação incidental ao aprendizado.`);
    else if (ganho <= 0) f.push(`Curva de aprendizado plana (${inc} → ${ime} → ${apr}): a repetição não trouxe ganho, o que reforça dificuldade de aquisição.`);
    else f.push(`Curva de aprendizado com ganho discreto (${inc} → ${ime} → ${apr}).`);
  }

  if (fluA) f.push(`Fluência verbal de ${flu} animais, no corte ou abaixo (≤ ${fluCut}) para a escolaridade informada — lembrando que a tarefa também sofre efeito de humor e de familiaridade.`);
  if (relA) f.push(`Desenho do relógio com ${rel}/5, indicando prejuízo visuoconstrutivo e/ou de planejamento.`);

  if ((perc !== null && perc <= 8) || (nom !== null && nom <= 8))
    f.push("Percepção visual e/ou nomeação abaixo da referência de 9/10: além do possível componente de linguagem, isso limita a leitura dos escores de memória, já que figura não identificada dificilmente é evocada.");

  f.push("Rastreio não fecha diagnóstico: interprete junto da história, da funcionalidade e do restante do exame.");
  return f;
}

function BBRC() {
  const [esc, setEsc] = useState(1);
  const [grid, setGrid] = useState({});
  const [feita, setFeita] = useState({});
  const [intr, setIntr] = useState(0);
  const [perc, setPerc] = useState(null);
  const [nom, setNom] = useState(null);
  const [relModo, setRelModo] = useState("shulman");
  const [rel, setRel] = useState(null);
  const [relItens, setRelItens] = useState({});
  const [relFeito, setRelFeito] = useState(false);
  const [flu, setFlu] = useState("");
  const [ok, fire] = useCopyOk();

  const marca = (fi, fk) => {
    setGrid((p) => ({ ...p, [`${fi}-${fk}`]: !p[`${fi}-${fk}`] }));
    setFeita((p) => ({ ...p, [fk]: true }));
  };
  const conta = (fk) => bbrcFigs.reduce((a, _, i) => a + (grid[`${i}-${fk}`] ? 1 : 0), 0);
  const aplicada = (fk) => !!feita[fk] || conta(fk) > 0;

  const fluN = flu.trim() === "" ? NaN : parseInt(flu, 10);
  const fluVal = isNaN(fluN) ? null : fluN;
  const fluCut = bbrcEsc[esc].flu;

  /* reconhecimento = alvos reconhecidos − distratores apontados */
  const recBruto = conta("rec");
  const recFinal = recBruto - intr;

  /* relógio: Shulman 0–5 ou checklist de 5 itens — ambos chegam ao mesmo escore */
  const relCount = relogioItens.reduce((a, _, i) => a + (relItens[i] ? 1 : 0), 0);
  const relAplic = relModo === "shulman" ? rel !== null : relCount > 0 || relFeito;
  const relVal = !relAplic ? null : relModo === "shulman" ? rel : relCount;

  const valorDe = (fk) => {
    if (!aplicada(fk)) return null;
    return fk === "rec" ? recFinal : conta(fk);
  };

  /* os 7 subtestes interpretáveis — percepção e nomeação não entram */
  const subs = [
    ...bbrcFases.slice(0, 3).map((f) => ({ lab: f.lab, v: valorDe(f.k), cut: f.cut, uni: "/10" })),
    { lab: "Fluência verbal", v: fluVal, cut: fluCut, uni: " animais" },
    { lab: "Desenho do relógio", v: relVal, cut: 2, uni: "/5" },
    ...bbrcFases.slice(3).map((f) => ({ lab: f.lab, v: valorDe(f.k), cut: f.cut, uni: "/10" })),
  ].map((x) => ({ ...x, resp: x.v !== null, alt: x.v !== null && x.v <= x.cut }));
  const respondidos = subs.filter((x) => x.resp).length;
  const alterados = subs.filter((x) => x.alt).length;
  const faltam = 7 - respondidos;

  let interp, tone;
  if (alterados === 0) { interp = "Dentro da normalidade esperada no rastreio"; tone = "teal"; }
  else if (alterados <= 2) { interp = "Sugestivo de possível comprometimento cognitivo leve"; tone = "amber"; }
  else { interp = "Sugestivo de comprometimento cognitivo significativo"; tone = "red"; }

  const laudo = bbrcInterp({
    perc, nom,
    inc: valorDe("inc"), ime: valorDe("ime"), apr: valorDe("apr"),
    tar: valorDe("tar"), rec: valorDe("rec"),
    flu: fluVal, fluCut, rel: relVal, alterados, faltam,
  });

  const mostra = (v, uni) => (v === null ? "não aplicado" : `${v}${uni}`);
  const text = `BBRC (Bateria Breve de Rastreio Cognitivo) — escolaridade: ${minusc(bbrcEsc[esc].lab)}. ` +
    `Percepção visual ${mostra(perc, "/10")}, nomeação ${mostra(nom, "/10")}, ` +
    subs.map((x) => `${minusc(x.lab)} ${mostra(x.v, x.uni)}`).join(", ") +
    (aplicada("rec") ? ` (${recBruto} alvos − ${intr} intrusões)` : "") +
    `. Subtestes alterados: ${alterados} de 7${faltam ? ` (${faltam} ainda não aplicado(s))` : ""} — ${minusc(interp)}. ` +
    `Interpretação: ${laudo.join(" ")}`;

  const zerar = () => {
    setGrid({}); setFeita({}); setIntr(0);
    setPerc(null); setNom(null); setFlu("");
    setRel(null); setRelItens({}); setRelFeito(false);
  };

  usePublicar("bbrc", respondidos === 0 && perc === null && nom === null ? null : {
    alterados, faltam, interp, laudo,
    escolaridade: bbrcEsc[esc].lab, fluCut,
    subs: subs.map((x) => [x.lab, x.v, x.uni, x.alt, x.resp]),
  });

  return (
    <div className="space-y-5">
      <ResultBar title="Subtestes alterados" value={`${alterados}`} suffix="/7" tone={tone}
        note={faltam ? `${interp} · ${faltam} subteste(s) ainda não aplicado(s)` : interp} />

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
        <b>Antes de começar:</b> tenha em mãos as pranchas oficiais — a de 10 figuras (percepção, nomeação,
        incidental, imediata e aprendizado) e a de 20 figuras (reconhecimento). O app é a folha de respostas;
        as figuras são material à parte.
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-teal-700">Escolaridade</h2>
        <p className="text-xs text-slate-400">Define o ponto de corte da fluência verbal.</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {bbrcEsc.map((e, i) => (
            <button key={e.lab} onClick={() => setEsc(i)}
              className={"rounded-xl border px-3 py-2 text-sm font-semibold transition-colors " +
                (esc === i ? "bg-teal-600 border-teal-600 text-white shadow-sm" : "bg-white border-slate-200 text-slate-600 hover:border-teal-300")}>
              <div>{e.lab}</div>
              <div className={"text-[11px] font-normal " + (esc === i ? "text-teal-50" : "text-slate-400")}>corte ≤ {e.flu} animais</div>
            </button>
          ))}
        </div>
      </section>

      {/* grade de respostas */}
      <section className="space-y-2">
        <h2 className="text-sm font-bold uppercase tracking-wide text-teal-700">Folha de respostas</h2>
        <p className="text-xs text-slate-400">
          Marque cada figura evocada, em cada etapa. Os totais são somados sozinhos.
        </p>
        <div className="rounded-xl border border-slate-200 bg-white p-2 overflow-x-auto">
          <div className="grid gap-1 min-w-[300px]" style={{ gridTemplateColumns: "minmax(0,1fr) repeat(5, 2.4rem)" }}>
            <div />
            {bbrcFases.map((f) => {
              const on = aplicada(f.k);
              return (
                <button key={f.k} onClick={() => setFeita((p) => ({ ...p, [f.k]: !p[f.k] }))} disabled={conta(f.k) > 0}
                  title={on ? `${f.lab} — aplicada` : `Marcar ${f.lab} como aplicada`}
                  className={"text-[10px] font-bold leading-tight py-1 rounded-md border transition-colors " +
                    (on ? "bg-teal-50 border-teal-200 text-teal-700" : "bg-white border-slate-200 text-slate-400")}>
                  {f.abbr}
                </button>
              );
            })}

            {bbrcFigs.map((fig, i) => (
              <Fragment key={fig}>
                <div className="text-xs text-slate-700 flex items-center pr-1 truncate">{i + 1}. {fig}</div>
                {bbrcFases.map((f) => {
                  const on = !!grid[`${i}-${f.k}`];
                  return (
                    <button key={f.k} onClick={() => marca(i, f.k)} title={`${fig} — ${f.lab}`}
                      className={"h-8 rounded-md border flex items-center justify-center transition-colors " +
                        (on ? "bg-teal-600 border-teal-600" : "bg-white border-slate-200 hover:border-teal-300")}>
                      {on && <Check size={14} className="text-white" />}
                    </button>
                  );
                })}
              </Fragment>
            ))}

            <div className="text-xs font-semibold text-slate-600 flex items-center pt-1">Total</div>
            {bbrcFases.map((f) => (
              <div key={f.k} className="text-sm font-bold text-center text-slate-700 pt-1">{conta(f.k)}</div>
            ))}
          </div>
        </div>
        <p className="text-[11px] text-slate-400">
          Uma etapa em que o paciente não evocou nenhuma figura conta como zero, não como pendente — para isso,
          toque no título da coluna para marcá-la como aplicada.
        </p>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
          <div className="min-w-0">
            <div className="text-sm text-slate-700">Intrusões no reconhecimento</div>
            <div className="text-xs text-slate-400">distratores apontados · reconhecimento = {recBruto} − {intr} = {recFinal}</div>
          </div>
          <NumField value={intr} onChange={setIntr} max={10} />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-teal-700">1. Identificação e nomeação</h2>
        <p className="text-xs text-slate-400">
          Mostre a prancha de 10 figuras e pergunte: “que figuras são estas?”. Não entram na contagem de subtestes alterados.
        </p>
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="text-sm font-semibold text-slate-800 mb-1">Percepção visual</div>
          <p className="text-xs text-slate-400 mb-2">Figuras corretamente identificadas, mesmo sem nomear direito.</p>
          <Picker value={perc} onChange={setPerc} options={n0a10} />
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="text-sm font-semibold text-slate-800 mb-1">Nomeação</div>
          <p className="text-xs text-slate-400 mb-2">Figuras nomeadas corretamente.</p>
          <Picker value={nom} onChange={setNom} options={n0a10} />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-teal-700">2. Etapas de memória</h2>
        <div className="space-y-2">
          {bbrcFases.map((f) => {
            const v = valorDe(f.k);
            const alt = v !== null && v <= f.cut;
            return (
              <Fragment key={f.k}>
                {f.k === "tar" && (
                  <div className="rounded-xl border-2 border-dashed border-amber-400 bg-amber-50 p-3 flex gap-3 items-start">
                    <Timer size={20} className="text-amber-600 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-amber-900">Pare aqui: intervalo de 5 minutos</p>
                      <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
                        Antes da memória tardia, aplique a <b>fluência verbal</b> e o <b>desenho do relógio</b> (seção 3, logo abaixo)
                        para preencher o intervalo. Só depois volte e pergunte as figuras — sem reapresentar a prancha.
                      </p>
                    </div>
                  </div>
                )}
                <div className={"rounded-xl border bg-white p-3 " + (alt ? "border-amber-300" : "border-slate-200")}>
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <span className="text-sm font-semibold text-slate-800">{f.lab}</span>
                    <Badge tone={v === null ? "slate" : alt ? "amber" : "teal"}>
                      {v === null ? `corte ≤ ${f.cut}` : `${v}/10 · ${alt ? "alterado" : "normal"}`}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-400">{f.hint}</p>
                </div>
              </Fragment>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-teal-700">3. Tarefas de interferência</h2>
        <div className={"rounded-xl border bg-white p-3 " + (fluVal !== null && fluVal <= fluCut ? "border-amber-300" : "border-slate-200")}>
          <div className="flex items-start justify-between gap-2 mb-1">
            <span className="text-sm font-semibold text-slate-800">Fluência verbal — animais em 1 minuto</span>
            <Badge tone={fluVal === null ? "slate" : fluVal <= fluCut ? "amber" : "teal"}>
              {fluVal === null ? `corte ≤ ${fluCut}` : fluVal <= fluCut ? "alterado" : "normal"}
            </Badge>
          </div>
          <p className="text-xs text-slate-400 mb-2">
            “Diga o nome de todos os animais que conseguir se lembrar em um minuto.” Conte apenas nomes válidos e sem repetição.
          </p>
          <div className="flex items-center gap-2">
            <input type="number" value={flu} min={0} max={99} placeholder="—" inputMode="numeric"
              onChange={(e) => setFlu(e.target.value)}
              className="w-20 text-center rounded-lg border border-slate-200 py-1.5 text-sm font-semibold text-slate-800 focus:border-teal-400 outline-none" />
            <span className="text-xs text-slate-400">animais</span>
          </div>
        </div>
        <div className={"rounded-xl border bg-white p-3 " + (relVal !== null && relVal <= 2 ? "border-amber-300" : "border-slate-200")}>
          <div className="flex items-start justify-between gap-2 mb-1">
            <span className="text-sm font-semibold text-slate-800">Desenho do relógio</span>
            <div className="flex gap-1 shrink-0">
              {[["shulman", "Shulman"], ["lista", "Checklist"]].map(([k, lb]) => (
                <button key={k} onClick={() => setRelModo(k)}
                  className={"px-2 py-1 rounded-lg text-[11px] font-semibold border transition-colors " +
                    (relModo === k ? "bg-teal-600 border-teal-600 text-white" : "bg-white border-slate-200 text-slate-500 hover:border-teal-300")}>
                  {lb}
                </button>
              ))}
            </div>
          </div>
          <p className="text-xs text-slate-400 mb-2">
            “Desenhe um relógio redondo e grande, coloque todos os números e marque 11 horas e 10 minutos.”
          </p>

          {relModo === "shulman" ? (
            <>
              <OptionList value={rel} onChange={setRel} options={[0, 1, 2, 3, 4, 5]} labels={shulman} />
            </>
          ) : (
            <>
              <div className="space-y-2">
                {relogioItens.map((it, i) => (
                  <CheckChip key={i} checked={!!relItens[i]}
                    onToggle={() => { setRelItens((p) => ({ ...p, [i]: !p[i] })); setRelFeito(true); }}>
                    {it}
                  </CheckChip>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-slate-100">
                <span className="text-xs text-slate-500">1 ponto por item</span>
                <button onClick={() => setRelFeito((v) => !v)} disabled={relCount > 0}
                  title={relAplic ? "Aplicado" : "Marcar como aplicado com 0 pontos"}>
                  <Badge tone={!relAplic ? "slate" : relVal <= 2 ? "amber" : "teal"}>
                    {relAplic ? `${relVal}/5` : "não aplicado"}
                  </Badge>
                </button>
              </div>
            </>
          )}
        </div>
        <p className="text-[11px] text-slate-400">
          Entra como alterado com escore ≤ 2, pelo critério adotado na bateria — é o corte menos consensual do conjunto.
          O checklist original considera normal apenas 5/5, então use-o como leitura qualitativa à parte.
          Com 0 ponto no checklist, toque no selo para marcá-lo como aplicado.
        </p>
      </section>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
        <p className="text-xs font-semibold text-slate-700 mb-2">Subtestes</p>
        <div className="space-y-1">
          {subs.map((x) => (
            <div key={x.lab} className="flex items-center gap-2 text-xs">
              <span className="text-slate-600 flex-1 min-w-0 truncate">{x.lab}</span>
              <span className="text-slate-400 whitespace-nowrap">{x.resp ? `${x.v}${x.uni}` : "—"}</span>
              <span className={"w-16 text-right font-semibold " +
                (!x.resp ? "text-slate-300" : x.alt ? "text-amber-600" : "text-teal-700")}>
                {!x.resp ? "pendente" : x.alt ? "alterado" : "normal"}
              </span>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-slate-500 mt-2 pt-2 border-t border-slate-200">
          0 subtestes alterados: normalidade esperada · 1 a 2: possível comprometimento cognitivo leve ·
          3 ou mais: comprometimento cognitivo significativo.
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="text-sm font-bold uppercase tracking-wide text-teal-700">Interpretação dos achados</h2>
        <div className="rounded-xl border border-teal-200 bg-teal-50 p-3 space-y-2">
          {laudo.map((p, i) => (
            <p key={i} className={"text-xs leading-relaxed " + (i === laudo.length - 1 && laudo.length > 1 ? "text-teal-600 italic pt-1 border-t border-teal-200" : "text-teal-900")}>
              {p}
            </p>
          ))}
        </div>
      </section>

      <CopyBlock text={text} ok={ok} onCopy={() => fire(text)} onReset={zerar} />
    </div>
  );
}

/* ================= EXAME NEUROLÓGICO =================
   Tudo começa no padrão normal e o texto final descreve só o que foge disso,
   que é como o exame costuma ser escrito no prontuário. */

const exSubs = [
  ["motor", "Motor"],
  ["invol", "Mov. involuntários"],
  ["nc", "Nervos cranianos"],
  ["sens", "Sensibilidade"],
  ["marcha", "Marcha e equilíbrio"],
  ["cef", "Exame cefaliátrico"],
  ["mrc", "MRC-SUM"],
];

const juntar = (a) => (a.length <= 1 ? a[0] || "" : a.slice(0, -1).join(", ") + " e " + a[a.length - 1]);
const maiusc1 = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

const n0a5 = [0, 1, 2, 3, 4, 5];
const mrcLegenda = [
  ["0", "nenhuma contração visível"],
  ["1", "contração visível, sem movimento da articulação"],
  ["2", "movimento apenas com a gravidade eliminada"],
  ["3", "vence a gravidade, mas não a resistência"],
  ["4", "vence resistência parcial"],
  ["5", "força normal"],
];
/* mrc: grupo que entra no escore somatório do MRC (6 por lado, 0–60) */
const exForca = [
  { k: "abdOmb", lab: "Abdução do ombro", seg: "Membros superiores", mrc: true },
  { k: "flexCot", lab: "Flexão do cotovelo", seg: "Membros superiores", mrc: true },
  { k: "extCot", lab: "Extensão do cotovelo", seg: "Membros superiores" },
  { k: "extPun", lab: "Extensão do punho", seg: "Membros superiores", mrc: true },
  { k: "preen", lab: "Preensão (flexores dos dedos)", seg: "Membros superiores" },
  { k: "abdDed", lab: "Abdução dos dedos (interósseos)", seg: "Membros superiores" },
  { k: "flexQua", lab: "Flexão do quadril", seg: "Membros inferiores", mrc: true },
  { k: "extJoe", lab: "Extensão do joelho", seg: "Membros inferiores", mrc: true },
  { k: "flexJoe", lab: "Flexão do joelho", seg: "Membros inferiores" },
  { k: "dorsi", lab: "Dorsiflexão do tornozelo", seg: "Membros inferiores", mrc: true },
  { k: "plant", lab: "Flexão plantar", seg: "Membros inferiores" },
  { k: "extHal", lab: "Extensão do hálux", seg: "Membros inferiores" },
];
const exSegmentos = ["Membros superiores", "Membros inferiores"];

const n0a4 = [0, 1, 2, 3, 4];
const refLabels = ["0", "1+", "2+", "3+", "4+"];
const refLegenda = [
  ["0", "abolido"],
  ["1+", "hipoativo"],
  ["2+", "normoativo"],
  ["3+", "vivo, com área reflexógena aumentada"],
  ["4+", "exaltado, com clônus"],
];
const exReflexos = [
  { k: "bic", lab: "Bicipital (C5–C6)" },
  { k: "tri", lab: "Tricipital (C7)" },
  { k: "est", lab: "Estilorradial (C5–C6)" },
  { k: "pat", lab: "Patelar (L2–L4)" },
  { k: "aqu", lab: "Aquileu (S1)" },
];

const exTonus = ["Normal", "Hipotonia", "Espasticidade", "Rigidez (roda denteada)", "Paratonia"];
const exTrofismo = ["Preservado", "Hipotrofia difusa", "Atrofia distal", "Atrofia proximal", "Atrofia focal"];
/* Movimentos involuntários: cada um com o seu território, por isso entram na
   mesma mecânica de camadas do mapa que a sensibilidade usa. */
const exInvolTipos = [
  ["Tremor de repouso", "Aparece com o segmento apoiado e relaxado; some ao movimento"],
  ["Tremor postural", "Surge ao manter a postura contra a gravidade"],
  ["Tremor cinético / de intenção", "Durante o movimento, piorando ao alvo"],
  ["Distonia", "Contração sustentada, com postura anômala e torção"],
  ["Coreia", "Movimentos breves, irregulares, que migram de um segmento a outro"],
  ["Atetose", "Movimentos lentos, sinuosos, sobretudo distais"],
  ["Balismo", "Movimentos amplos e violentos, de raiz do membro"],
  ["Mioclonia", "Abalos breves, em choque"],
  ["Asterixe", "Perda súbita do tônus na postura (mioclonia negativa)"],
  ["Tiques", "Movimentos estereotipados, precedidos de urgência e suprimíveis"],
  ["Fasciculações", "Contrações de pequenos feixes, sem deslocar a articulação"],
  ["Mioquimia", "Ondulação contínua e fina da musculatura"],
  ["Discinesia induzida por levodopa", "Coreoatetose no pico de dose ou bifásica"],
  ["Discinesia tardia", "Padrão orobucolingual, por bloqueio dopaminérgico crônico"],
  ["Estereotipias", "Movimentos repetitivos, iguais entre si, sem urgência prévia"],
];
const exInvolIntens = ["Leve", "Moderada", "Acentuada"];
/* as formas em prosa são neutras de propósito: a mesma frase serve ao tremor
   (masculino) e à distonia (feminino) */
const exInvolCarac = [
  ["Em repouso", "presente em repouso"],
  ["À manutenção da postura", "presente à manutenção da postura"],
  ["Durante o movimento", "presente durante o movimento"],
  ["Com tarefa específica (escrita, fala)", "com desencadeamento por tarefa específica"],
  ["Desaparece no sono", "com desaparecimento no sono"],
  ["Melhora com álcool", "com melhora após álcool"],
  ["Suprimível voluntariamente", "com supressão voluntária"],
  ["Precedido de urgência sensitiva", "com urgência sensitiva prévia"],
  ["Melhora com gesto antagonista", "com melhora ao gesto antagonista"],
  ["Piora com estresse ou ansiedade", "com piora ao estresse ou à ansiedade"],
];
const exInvolCaracFrase = Object.fromEntries(exInvolCarac);
const novoAchadoInvol = () => ({ tipo: "Tremor de repouso", sites: {}, intensidade: "Moderada", carac: [], obs: "" });

/* ---- exame cefaliátrico ---- */
/* A ICHD-3 grada a dor à palpação de 0 a 3 em frontal, temporal, masseter,
   pterigóideo, esternocleidomastóideo, esplênio e trapézio, somando um escore
   total de sensibilidade pericraniana. Os demais pontos abaixo são do exame
   da cefaleia, mas não entram nesse escore — ficam marcados com ponto. */
const cefGraus = ["sem dor", "dor leve", "dor moderada", "dor intensa, com esgar ou retirada"];
const cefLegenda = [
  ["0", "sem dor à palpação"],
  ["1", "dor leve, referida pelo paciente"],
  ["2", "dor moderada"],
  ["3", "dor intensa, com esgar facial ou retirada"],
];
const n0a3 = [0, 1, 2, 3];
/* Três vistas, para os pontos não se amontoarem num desenho só. Nas vistas de
   frente e posterior a posição é a do lado direito do paciente e o esquerdo é o
   espelho em torno de x = 120; no perfil só um lado aparece de cada vez.
   Na vista posterior o lado direito do paciente fica à direita da figura. */
const cefVistas = [["f", "Frente"], ["ld", "Perfil D"], ["le", "Perfil E"], ["p", "Posterior"]];
const cefPontos = [
  { k: "frontal", lab: "Frontal", tts: true, vista: "f", p: [96, 72] },
  { k: "supraorb", lab: "Nervo supraorbitário", tts: false, vista: "f", p: [104, 102] },
  { k: "infraorb", lab: "Nervo infraorbitário", tts: false, vista: "f", p: [96, 148] },
  { k: "temporal", lab: "Temporal", tts: true, vista: "l", p: [106, 86] },
  { k: "auriculo", lab: "Nervo auriculotemporal", tts: false, vista: "l", p: [132, 108] },
  { k: "atm", lab: "Articulação temporomandibular", tts: false, vista: "l", p: [116, 132] },
  { k: "masseter", lab: "Masseter", tts: true, vista: "l", p: [100, 156] },
  { k: "pterig", lab: "Pterigóideo", tts: true, vista: "l", p: [130, 162] },
  { k: "ecm", lab: "Esternocleidomastóideo", tts: true, vista: "l", p: [160, 202] },
  { k: "occMenor", lab: "Nervo occipital menor", tts: false, vista: "p", p: [172, 126] },
  { k: "occMaior", lab: "Nervo occipital maior", tts: false, vista: "p", p: [144, 140] },
  { k: "mastoide", lab: "Processo mastoide", tts: false, vista: "p", p: [170, 158] },
  { k: "esplenio", lab: "Esplênio", tts: true, vista: "p", p: [140, 196] },
  { k: "trapezio", lab: "Trapézio", tts: true, vista: "p", p: [166, 238] },
];
const cefCor = ["#e2e8f0", "#fcd34d", "#f59e0b", "#dc2626"];
const cefBorda = ["#94a3b8", "#d97706", "#b45309", "#991b1b"];
const cefArteria = ["Normal", "Dolorosa", "Espessada e endurecida", "Dolorosa e espessada", "Sem pulso", "Não palpada"];
const cefChaves = cefPontos.flatMap((p) => [`${p.k}-d`, `${p.k}-e`]);
const ttsSoma = (v) => cefPontos.filter((p) => p.tts).reduce((a, p) => a + (v[`${p.k}-d`] || 0) + (v[`${p.k}-e`] || 0), 0);
const exPlantar = ["Flexor", "Indiferente", "Extensor (Babinski)"];
const exClonus = ["Ausente", "Esgotável", "Inesgotável"];

const ncList = [
  { k: "i", rom: "I", lab: "I — Olfatório", hint: "Odores familiares, uma narina de cada vez." },
  { k: "ii", rom: "II", lab: "II — Óptico", hint: "Acuidade, campo por confrontação, reflexo fotomotor e fundo de olho." },
  { k: "iii", rom: "III, IV e VI", lab: "III, IV e VI — Oculomotricidade e pupilas", hint: "Motricidade ocular nas seis direções, ptose, diplopia, tamanho e reatividade pupilar." },
  { k: "v", rom: "V", lab: "V — Trigêmeo", hint: "Sensibilidade das três divisões, reflexo córneo-palpebral e músculos da mastigação." },
  { k: "vii", rom: "VII", lab: "VII — Facial", hint: "Enrugar a testa, fechar os olhos com força e mostrar os dentes; separe central de periférico pela testa." },
  { k: "viii", rom: "VIII", lab: "VIII — Vestibulococlear", hint: "Audição, Weber e Rinne, nistagmo e head impulse." },
  { k: "ix", rom: "IX e X", lab: "IX e X — Glossofaríngeo e vago", hint: "Elevação do véu, úvula centrada, reflexo nauseoso, voz e deglutição." },
  { k: "xi", rom: "XI", lab: "XI — Acessório", hint: "Esternocleidomastóideo e trapézio contra resistência." },
  { k: "xii", rom: "XII", lab: "XII — Hipoglosso", hint: "Protrusão da língua, desvio, atrofia e fasciculações." },
];

/* Zonas do mapa do exame — mesma silhueta do mapa da fibromialgia, mas com
   face, mãos e pés clicáveis, que é onde o déficit sensitivo costuma começar. */
const EX_FRENTE = [
  { id: "face", lab: "Face", nom: "face", e: [100, 30, 22, 25] },
  { id: "pescoco", lab: "Pescoço", nom: "pescoço", r: [90, 52, 20, 16, 4] },
  { id: "ombro-d", lab: "Ombro D", nom: "ombro direito", d: "M50,72 Q64,64 80,70 L80,100 L54,100 Q46,86 50,72 Z" },
  { id: "ombro-e", lab: "Ombro E", nom: "ombro esquerdo", d: "M150,72 Q136,64 120,70 L120,100 L146,100 Q154,86 150,72 Z" },
  { id: "torax", lab: "Tórax", nom: "tórax", torso: true, d: "M80,70 L120,70 L120,124 L80,124 Z" },
  { id: "abdome", lab: "Abdome", nom: "abdome", torso: true, d: "M80,124 L120,124 L118,172 L82,172 Z" },
  { id: "braco-d", lab: "Braço D", nom: "braço direito", r: [44, 102, 28, 52, 13] },
  { id: "braco-e", lab: "Braço E", nom: "braço esquerdo", r: [128, 102, 28, 52, 13] },
  { id: "antebraco-d", lab: "Antebraço D", nom: "antebraço direito", r: [42, 157, 26, 50, 12] },
  { id: "antebraco-e", lab: "Antebraço E", nom: "antebraço esquerdo", r: [132, 157, 26, 50, 12] },
  { id: "mao-d", lab: "Mão D", nom: "mão direita", e: [55, 215, 11, 12] },
  { id: "mao-e", lab: "Mão E", nom: "mão esquerda", e: [145, 215, 11, 12] },
  { id: "quadril-d", lab: "Quadril D", nom: "quadril direito", d: "M82,172 L100,172 L100,208 L78,208 Q75,188 82,172 Z" },
  { id: "quadril-e", lab: "Quadril E", nom: "quadril esquerdo", d: "M118,172 L100,172 L100,208 L122,208 Q125,188 118,172 Z" },
  { id: "coxa-d", lab: "Coxa D", nom: "coxa direita", r: [77, 210, 22, 70, 11] },
  { id: "coxa-e", lab: "Coxa E", nom: "coxa esquerda", r: [101, 210, 22, 70, 11] },
  { id: "perna-d", lab: "Perna D", nom: "perna direita", r: [79, 282, 19, 78, 9] },
  { id: "perna-e", lab: "Perna E", nom: "perna esquerda", r: [102, 282, 19, 78, 9] },
  { id: "pe-d", lab: "Pé D", nom: "pé direito", e: [88, 366, 11, 8] },
  { id: "pe-e", lab: "Pé E", nom: "pé esquerdo", e: [112, 366, 11, 8] },
];
const EX_COSTAS = [
  { id: "dorso-sup", lab: "Dorso superior", nom: "dorso superior", d: "M80,70 L120,70 L120,124 L80,124 Z" },
  { id: "dorso-inf", lab: "Dorso inferior (lombar)", nom: "região lombar", d: "M80,124 L120,124 L118,172 L82,172 Z" },
];
const EX_ZONAS = [...EX_FRENTE, ...EX_COSTAS];

const exModalidades = [
  "Tátil", "Dolorosa", "Térmica",
  "Vibratória (palestesia)", "Proprioceptiva (cinético-postural)", "Discriminativa (grafestesia, estereognosia)",
];
const exTipoSens = ["Hipoestesia", "Anestesia", "Hiperestesia", "Alodínia", "Parestesia", "Disestesia"];
const exPadroes = [
  "Não especificado",
  "Distal e simétrico (em bota e luva)",
  "Nível sensitivo",
  "Radicular / dermatomal",
  "Território de nervo periférico",
  "Multifocal (mononeuropatia múltipla)",
  "Hemicorpo",
  "Suspenso (siringomiélico)",
  "Em mancha / não sistematizado",
];
/* como cada padrão entra na frase — "em padrão nível sensitivo" não se diz */
const exPadraoFrase = {
  "Distal e simétrico (em bota e luva)": "em padrão distal e simétrico (em bota e luva)",
  "Nível sensitivo": "com nível sensitivo",
  "Radicular / dermatomal": "em padrão radicular (dermatomal)",
  "Território de nervo periférico": "em território de nervo periférico",
  "Multifocal (mononeuropatia múltipla)": "em padrão multifocal, sugerindo mononeuropatia múltipla",
  "Hemicorpo": "em hemicorpo",
  "Suspenso (siringomiélico)": "em padrão suspenso (siringomiélico)",
  "Em mancha / não sistematizado": "em mancha, sem sistematização",
};

/* Um exame sensitivo pode ter mais de um achado com territórios, modalidades e
   padrões diferentes — mononeuropatia múltipla, polineuropatia somada a uma
   radiculopatia. Cada achado é uma camada com a sua cor no mapa. */
const exCores = [
  { nome: "verde", fill: "#0d9488", stroke: "#0f766e", ponto: "bg-teal-600", ativo: "border-teal-400 bg-teal-50" },
  { nome: "âmbar", fill: "#d97706", stroke: "#b45309", ponto: "bg-amber-600", ativo: "border-amber-400 bg-amber-50" },
  { nome: "roxo", fill: "#7c3aed", stroke: "#6d28d9", ponto: "bg-violet-600", ativo: "border-violet-400 bg-violet-50" },
  { nome: "rosa", fill: "#db2777", stroke: "#be185d", ponto: "bg-pink-600", ativo: "border-pink-400 bg-pink-50" },
  { nome: "azul", fill: "#2563eb", stroke: "#1d4ed8", ponto: "bg-blue-600", ativo: "border-blue-400 bg-blue-50" },
];
const novoAchadoSens = () => ({ sites: {}, tipo: "Hipoestesia", modal: [], padrao: "Não especificado", obs: "" });
const regioesDe = (a) => EX_ZONAS.filter((z) => a.sites[z.id]);

const exMarchas = [
  ["Normal", "Base, comprimento do passo e balanço dos braços preservados"],
  ["Hemiparética (ceifante)", "Circundução do membro inferior; braço fletido e aduzido"],
  ["Escarvante", "Pé caído; eleva o joelho para não arrastar a ponta do pé"],
  ["Atáxica cerebelar", "Base alargada, passos irregulares, desvio para um lado"],
  ["Atáxica sensitiva (talonante)", "Olha para os próprios pés; piora muito no escuro"],
  ["Parkinsoniana", "Passos curtos e arrastados, festinação, pouco balanço dos braços"],
  ["Em tesoura (espástica)", "Adução das coxas, passos curtos e rígidos"],
  ["Anserina (miopática)", "Báscula da pelve por fraqueza de cintura pélvica"],
  ["Apráxica (magnética)", "Pés como que colados ao chão, com dificuldade de iniciar"],
  ["Antálgica", "Encurta o tempo de apoio no lado que dói"],
  ["Cautelosa", "Lenta e com base alargada, sem padrão neurológico definido"],
];
const exRomberg = [
  ["Negativo", "Mantém-se em pé de olhos fechados"],
  ["Positivo", "Oscila ou cai ao fechar os olhos"],
  ["Positivo com latência", "Cai após alguns segundos — sugere origem vestibular"],
  ["Não testado", null],
];
const exTandem = [["Normal", null], ["Instável", null], ["Incapaz", null], ["Não testado", null]];
const exPull = [
  ["Normal", "Recupera em até dois passos"],
  ["Retropulsão com recuperação", "Três ou mais passos, mas recupera sozinho"],
  ["Cairia se não amparado", "Sem resposta postural"],
  ["Não testado", null],
];
const exCereb = ["Normal", "Alterado à direita", "Alterado à esquerda", "Alterado bilateralmente", "Não testado"];
const exProvasCereb = [
  { k: "indexNariz", lab: "Índex-nariz" },
  { k: "calcJoelho", lab: "Calcanhar-joelho" },
  { k: "diadoco", lab: "Diadococinesia", fem: true },
];
/* concorda o achado com o gênero da prova: a diadococinesia fica "alterada" */
const concCereb = (p, v) => (p.fem ? v.replace("Alterado", "Alterada") : v);

/* ---- blocos de interface do exame ---- */
function Secao({ titulo, nota, children }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <div className="text-sm font-semibold text-slate-800">{titulo}</div>
      {nota && <p className="text-[11px] text-slate-400 leading-snug mt-0.5">{nota}</p>}
      <div className="mt-2">{children}</div>
    </div>
  );
}

function Legenda({ itens }) {
  return (
    <div className="rounded-lg bg-slate-50 border border-slate-200 p-2 mb-2 grid gap-0.5 sm:grid-cols-2">
      {itens.map(([n, t]) => (
        <div key={n} className="text-[11px] text-slate-500 flex gap-1.5">
          <b className="text-slate-600 w-5 shrink-0">{n}</b><span>{t}</span>
        </div>
      ))}
    </div>
  );
}

/* Item bilateral: os dois lados na mesma linha e a legenda só uma vez por seção.
   O valor normal fica discreto; qualquer desvio aparece em âmbar. */
function ParLados({ lab, nome, opts, labels, normal, vd, ve, onD, onE }) {
  const lado = (sig, val, on) => (
    <div className="flex items-center gap-1">
      <span className="text-[10px] font-bold text-slate-400 w-2.5">{sig}</span>
      <div className="flex gap-0.5">
        {opts.map((o, i) => {
          const sel = val === o;
          return (
            <button key={o} onClick={() => on(o)} aria-label={`${nome || ""} ${sig} ${labels ? labels[i] : o}`}
              className={"w-7 h-7 rounded-md text-[11px] font-bold border transition-colors " +
                (sel
                  ? (o === normal ? "bg-slate-600 border-slate-600 text-white" : "bg-amber-500 border-amber-500 text-white")
                  : "bg-white border-slate-200 text-slate-400 hover:border-teal-400 hover:text-teal-600")}>
              {labels ? labels[i] : dec(o)}
            </button>
          );
        })}
      </div>
    </div>
  );
  return (
    <div className="py-2 border-b border-slate-100 last:border-0 last:pb-0">
      <div className="text-[13px] text-slate-700 mb-1.5">{lab}</div>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5">
        {lado("D", vd, onD)}
        {lado("E", ve, onE)}
      </div>
    </div>
  );
}

/* Escolha única em lista, com o achado normal discreto e o alterado em âmbar. */
function EscolhaUnica({ value, onChange, opts, normal, grid }) {
  return (
    <div className={grid ? "grid sm:grid-cols-2 gap-1.5" : "space-y-1"}>
      {opts.map((o) => {
        const [v, desc] = Array.isArray(o) ? o : [o, null];
        const sel = value === v;
        const neutro = normal === undefined || v === normal || v === "Não testado" || v === "Não especificado";
        return (
          <button key={v} onClick={() => onChange(v)}
            className={"w-full text-left px-2.5 py-1.5 rounded-lg border text-[13px] transition-colors " +
              (sel
                ? (neutro ? "bg-slate-100 border-slate-400 text-slate-800 font-medium"
                          : "bg-amber-50 border-amber-400 text-amber-900 font-medium")
                : "bg-white border-slate-200 text-slate-600 hover:border-teal-300 hover:bg-teal-50/40")}>
            {v}
            {desc && <span className="block text-[11px] text-slate-400 leading-snug">{desc}</span>}
          </button>
        );
      })}
    </div>
  );
}

function CampoTexto({ value, onChange, ph, rows }) {
  const cls = "w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-[13px] text-slate-800 placeholder:text-slate-400 focus:border-teal-400 outline-none";
  return rows
    ? <textarea rows={rows} value={value} placeholder={ph} onChange={(e) => onChange(e.target.value)} className={cls} />
    : <input value={value} placeholder={ph} onChange={(e) => onChange(e.target.value)} className={cls} />;
}

function MapaExame({ toggle, paint }) {
  return (
    <div className="grid grid-cols-3 gap-2 items-start">
      <div className="col-span-2">
        <BodyFig caption="Frente" zones={EX_FRENTE} toggle={toggle} paint={paint}
          width="max-w-[240px]" sideLeft="D" sideRight="E" />
      </div>
      <BodyFig caption="Costas" zones={EX_COSTAS} extraInert={EX_FRENTE.filter((z) => !z.torso)}
        toggle={toggle} paint={paint} width="max-w-[130px]" sideLeft="E" sideRight="D" />
    </div>
  );
}

/* Lista de achados desenhados no mapa, cada um com a sua cor. Serve tanto à
   sensibilidade quanto aos movimentos involuntários: a mecânica é a mesma —
   territórios independentes, cada um com as suas características. */
function AchadosMapa({ lista, ativo, setAtivo, onAdd, onRemove, onLimpar, toggleSite, nome, rotuloAdd, resumo, campos, nota, dica }) {
  const pinta = (id) => {
    const i = lista.findIndex((a) => a.sites[id]);
    return i < 0 ? null : exCores[i % exCores.length];
  };
  return (
    <>
      <Secao titulo="Onde" nota={nota}>
        <MapaExame toggle={toggleSite} paint={pinta} />
      </Secao>

      <div className="space-y-2">
        {lista.map((a, i) => {
          const cor = exCores[i % exCores.length];
          const at = i === ativo;
          const regs = regioesDe(a);
          return (
            <div key={i} className={"rounded-xl border bg-white " + (at ? cor.ativo : "border-slate-200")}>
              <button onClick={() => setAtivo(i)} className="w-full flex items-center gap-2 px-3 py-2 text-left">
                <span className={"w-3 h-3 rounded-full shrink-0 " + cor.ponto} />
                <span className="text-[13px] font-semibold text-slate-800 shrink-0">
                  {lista.length > 1 ? `${nome} ${i + 1}` : nome}
                </span>
                <span className="text-[11px] text-slate-500 truncate">
                  {resumo(a)} · {regs.length ? `${regs.length} região(ões)` : "nenhuma região no mapa"}
                </span>
                {!at && <span className="ml-auto text-[11px] text-slate-400 shrink-0">editar</span>}
              </button>

              {at && (
                <div className="px-3 pb-3 space-y-3 border-t border-slate-100 pt-3">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Regiões marcadas</div>
                    {regs.length
                      ? <p className="text-[12px] text-slate-600 leading-snug">{juntar(regs.map((z) => z.nom))}.</p>
                      : <p className="text-[12px] text-slate-400">Toque no mapa acima para marcar o território deste achado.</p>}
                  </div>
                  {campos(a, i)}
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => onLimpar(i)}
                      className="px-2.5 py-1 rounded-lg text-[12px] font-semibold border border-slate-200 text-slate-600 hover:border-teal-300">
                      Limpar as regiões
                    </button>
                    {lista.length > 1 && (
                      <button onClick={() => onRemove(i)}
                        className="px-2.5 py-1 rounded-lg text-[12px] font-semibold border border-rose-200 text-rose-600 hover:bg-rose-50">
                        Remover este achado
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {lista.length < exCores.length && (
          <button onClick={onAdd}
            className="w-full px-3 py-2 rounded-xl text-[13px] font-semibold border border-dashed border-slate-300 text-slate-600 hover:border-teal-400 hover:text-teal-700">
            {rotuloAdd}
          </button>
        )}
        {dica && <p className="text-[11px] text-slate-400 leading-relaxed">{dica}</p>}
      </div>
    </>
  );
}

/* Cabeça esquemática para a palpação pericraniana. Cada ponto é clicável e o
   clique percorre 0 → 1 → 2 → 3 → 0, que é o ritmo de quem está palpando. */
/* traços do rosto: só para situar o ponto, nunca clicáveis */
const traco = { fill: "none", stroke: "#cbd5e1", strokeWidth: 2, strokeLinecap: "round" };
const marco = { fill: "#94a3b8" };

function DesenhoFrente() {
  return (
    <>
      <path d="M120,26 C168,26 198,66 198,112 C198,134 194,152 188,168 C180,200 160,234 120,256 C80,234 60,200 52,168 C46,152 42,134 42,112 C42,66 72,26 120,26 Z" {...inert} />
      <ellipse cx="42" cy="132" rx="9" ry="18" {...inert} />
      <ellipse cx="198" cy="132" rx="9" ry="18" {...inert} />
      {/* sobrancelhas, olhos, nariz e boca */}
      <path d="M74,106 Q92,97 110,105" {...traco} />
      <path d="M130,105 Q148,97 166,106" {...traco} />
      <ellipse cx="92" cy="122" rx="13" ry="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.6" />
      <ellipse cx="148" cy="122" rx="13" ry="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.6" />
      <circle cx="92" cy="122" r="4" fill="#cbd5e1" />
      <circle cx="148" cy="122" r="4" fill="#cbd5e1" />
      <path d="M116,124 L110,158 Q120,166 130,158 L124,124" {...traco} />
      <path d="M100,192 Q120,201 140,192" {...traco} />
    </>
  );
}

function DesenhoPerfil() {
  return (
    <>
      {/* perfil voltado para a esquerda; o lado esquerdo do paciente é espelhado */}
      <path d="M126,24 C168,24 196,56 196,100 C196,128 188,150 174,168 L154,182
               C138,196 108,198 94,186 C86,180 84,172 88,164
               C78,162 74,154 80,148 C72,144 68,138 72,132
               C62,128 54,124 58,118 C62,112 70,108 74,102
               L64,100 C70,90 78,84 82,74 C88,50 100,28 126,24 Z" {...inert} />
      <ellipse cx="140" cy="134" rx="13" ry="19" {...inert} />
      <ellipse cx="140" cy="134" rx="6" ry="9" fill="none" stroke="#cbd5e1" strokeWidth="1.6" />
      {/* arco zigomático e borda da mandíbula, que guiam a palpação */}
      <path d="M126,118 L96,112" {...traco} />
      <path d="M150,180 L100,186" {...traco} />
      <path d="M80,96 Q90,91 100,95" {...traco} />
      <ellipse cx="92" cy="108" rx="7" ry="5" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.6" />
      <path d="M78,156 L94,158" {...traco} />
      {/* pescoço e ombro */}
      <path d="M156,182 C166,206 178,220 196,230 L202,292 L50,292 C54,250 76,228 104,218 L112,194 Z" {...inert} />
    </>
  );
}

function DesenhoPosterior() {
  return (
    <>
      <path d="M120,18 C176,18 194,62 192,104 C190,136 176,162 152,178 L88,178 C64,162 50,136 48,104 C46,62 64,18 120,18 Z" {...inert} />
      <ellipse cx="50" cy="144" rx="8" ry="15" {...inert} />
      <ellipse cx="190" cy="144" rx="8" ry="15" {...inert} />
      <rect x="96" y="170" width="48" height="40" rx="9" {...inert} />
      <path d="M40,292 Q52,232 92,212 L148,212 Q188,232 200,292 Z" {...inert} />
      {/* protuberância occipital externa: é dela que se mede o occipital maior */}
      <path d="M120,112 l7,6 -7,6 -7,-6 Z" {...marco} />
      <path d="M120,118 L144,140" stroke="#cbd5e1" strokeWidth="1.4" strokeDasharray="3 3" fill="none" />
      <path d="M120,118 L96,140" stroke="#cbd5e1" strokeWidth="1.4" strokeDasharray="3 3" fill="none" />
      <text x="120" y="102" fontSize="8.5" textAnchor="middle" fill="#94a3b8">protuberância occipital</text>
    </>
  );
}

function CabecaFig({ vista, valores, onPonto }) {
  const base = vista[0];
  const ladoE = vista === "le";
  const pts = cefPontos.filter((p) => p.vista === base);
  /* no perfil só um lado existe; de frente e por trás, os dois */
  const alvos = base === "l"
    ? pts.map((p) => [p, ladoE ? "e" : "d", ladoE ? 240 - p.p[0] : p.p[0]])
    : pts.flatMap((p) => [[p, "d", p.p[0]], [p, "e", 240 - p.p[0]]]);
  const legenda = base === "f" ? ["D", "E"] : base === "p" ? ["E", "D"] : ladoE ? ["", "lado E"] : ["lado D", ""];
  return (
    <svg viewBox="0 0 240 300" className="w-full h-auto mx-auto max-w-[340px]" role="img"
      aria-label={`Pontos de palpação — ${cefVistas.find(([k]) => k === vista)[1]}`}>
      <g transform={ladoE ? "translate(240,0) scale(-1,1)" : undefined}>
        {base === "f" ? <DesenhoFrente /> : base === "l" ? <DesenhoPerfil /> : <DesenhoPosterior />}
      </g>
      {alvos.map(([p, s, cx]) => {
        const v = valores[`${p.k}-${s}`] || 0;
        return (
          <g key={p.k + s} onClick={() => onPonto(`${p.k}-${s}`)} className="cursor-pointer">
            <title>{`${p.lab} ${s === "d" ? "D" : "E"} — ${cefGraus[v]}`}</title>
            {/* tracejado: ponto do exame da cefaleia que não entra no escore */}
            <circle cx={cx} cy={p.p[1]} r="11" fill={cefCor[v]} stroke={cefBorda[v]} strokeWidth="1.6"
              strokeDasharray={p.tts ? undefined : "3.5 2.5"} />
            {v > 0 && (
              <text x={cx} y={p.p[1] + 4.2} fontSize="12" fontWeight="700" textAnchor="middle"
                fill={v >= 2 ? "#ffffff" : "#92400e"} style={{ pointerEvents: "none" }}>{v}</text>
            )}
          </g>
        );
      })}
      <text x="10" y="40" fontSize="13" fontWeight="700" fill="#94a3b8">{legenda[0]}</text>
      <text x="230" y="40" fontSize="13" fontWeight="700" textAnchor="end" fill="#94a3b8">{legenda[1]}</text>
    </svg>
  );
}

/* ---- estado e texto ---- */
const exameInicial = () => ({
  tonus: "Normal", trofismo: "Preservado", motorObs: "",
  involPres: false, invol: [], involAtivo: 0,
  forca: Object.fromEntries(exForca.flatMap((g) => [[`${g.k}-d`, 5], [`${g.k}-e`, 5]])),
  ref: Object.fromEntries(exReflexos.flatMap((r) => [[`${r.k}-d`, 2], [`${r.k}-e`, 2]])),
  plantarD: "Flexor", plantarE: "Flexor", clonusD: "Ausente", clonusE: "Ausente",
  nc: {}, ncTxt: {},
  sensAlt: false, sens: [], sensAtivo: 0,
  marcha: "Normal", marchaObs: "",
  romberg: "Negativo", tandem: "Normal", pull: "Não testado",
  indexNariz: "Normal", calcJoelho: "Normal", diadoco: "Normal", equiObs: "",
  cefFeito: false,
  cefPal: Object.fromEntries(cefChaves.map((k) => [k, 0])),
  cefRepro: {}, cefArtD: "Normal", cefArtE: "Normal", cefObs: "",
});

const mrcSoma = (f) => exForca.filter((g) => g.mrc).reduce((a, g) => a + f[`${g.k}-d`] + f[`${g.k}-e`], 0);

function textoExame(S) {
  const F = [];

  /* nervos cranianos */
  const ncAlt = ncList.filter((n) => S.nc[n.k] === "alt");
  const ncNT = ncList.filter((n) => S.nc[n.k] === "nt");
  let nc = ncAlt.length
    ? "Nervos cranianos — " + ncAlt.map((n) => {
        const o = (S.ncTxt[n.k] || "").trim();
        return `${n.rom}: ${o ? minusc(o).replace(/\.$/, "") : "alterado"}`;
      }).join("; ")
    : "Nervos cranianos sem alterações";
  if (ncNT.length) nc += `. Não testado${ncNT.length > 1 ? "s" : ""}: ${juntar(ncNT.map((n) => n.rom))}`;
  F.push(nc + ".");

  /* trofismo e tônus */
  F.push(maiusc1(juntar([`tônus ${minusc(S.tonus)}`, `trofismo ${minusc(S.trofismo)}`])) + ".");

  /* movimentos involuntários */
  const invol = S.involPres ? S.invol : [];
  if (!invol.length) F.push("Sem movimentos involuntários.");
  else {
    F.push("Movimentos involuntários — " + invol.map((a) => {
      const terr = regioesDe(a).map((z) => z.nom);
      let t = minusc(a.tipo);
      t += terr.length ? ` em ${juntar(terr)}` : " (território não assinalado no mapa)";
      t += `, de intensidade ${minusc(a.intensidade)}`;
      if (a.carac.length) t += `, ${juntar(a.carac.map((c) => exInvolCaracFrase[c] || minusc(c)))}`;
      if (a.obs.trim()) t += ` (${minusc(a.obs.trim().replace(/\.$/, ""))})`;
      return t;
    }).join("; ") + ".");
  }

  /* força */
  const fraco = exForca.filter((g) => S.forca[`${g.k}-d`] < 5 || S.forca[`${g.k}-e`] < 5);
  if (!fraco.length) F.push("Força preservada e simétrica (MRC 5) em todos os grupos examinados.");
  else {
    F.push("Força — " + fraco.map((g) => {
      const d = S.forca[`${g.k}-d`], e = S.forca[`${g.k}-e`];
      return d === e ? `${minusc(g.lab)} ${d} bilateralmente` : `${minusc(g.lab)} ${d} à direita e ${e} à esquerda`;
    }).join("; ") + "; demais grupos com força normal (MRC 5).");
    const soma = mrcSoma(S.forca);
    if (soma < 60) {
      let t = `Escore somatório do MRC (MRC-SUM): ${soma}/60`;
      if (soma < 36) t += " — fraqueza grave";
      else if (soma < 48) t += " — abaixo de 48, compatível com fraqueza generalizada significativa";
      F.push(t + ".");
    }
  }
  if (S.motorObs.trim()) F.push(maiusc1(S.motorObs.trim().replace(/\.$/, "")) + ".");

  /* reflexos */
  const refAlt = exReflexos.filter((r) => S.ref[`${r.k}-d`] !== 2 || S.ref[`${r.k}-e`] !== 2);
  if (!refAlt.length) F.push("Reflexos profundos presentes e simétricos (2+).");
  else {
    F.push("Reflexos profundos — " + refAlt.map((r) => {
      const d = refLabels[S.ref[`${r.k}-d`]], e = refLabels[S.ref[`${r.k}-e`]];
      return d === e ? `${minusc(r.lab)} ${d} bilateralmente` : `${minusc(r.lab)} ${d} à direita e ${e} à esquerda`;
    }).join("; ") + "; demais normoativos (2+).");
  }
  const plant = S.plantarD === S.plantarE
    ? `Cutâneo-plantar ${minusc(S.plantarD)} bilateralmente`
    : `Cutâneo-plantar ${minusc(S.plantarD)} à direita e ${minusc(S.plantarE)} à esquerda`;
  const clon = S.clonusD === "Ausente" && S.clonusE === "Ausente"
    ? "sem clônus"
    : `clônus ${S.clonusD === S.clonusE ? `${minusc(S.clonusD)} bilateralmente`
        : `${minusc(S.clonusD)} à direita e ${minusc(S.clonusE)} à esquerda`}`;
  F.push(`${plant}, ${clon}.`);

  /* sensibilidade — um achado por território/padrão, descritos em sequência */
  const sens = S.sensAlt ? S.sens : [];
  if (!sens.length) F.push("Sensibilidade preservada nas modalidades testadas.");
  else {
    const frases = sens.map((a) => {
      const terr = regioesDe(a).map((z) => z.nom);
      const mod = a.modal.map((m) => minusc(m.replace(/ \(.*\)$/, "")));
      let t = minusc(a.tipo);
      if (mod.length) t += ` ${juntar(mod)}`;
      t += terr.length ? ` em ${juntar(terr)}` : " (território não assinalado no mapa)";
      if (a.padrao !== "Não especificado") t += `, ${exPadraoFrase[a.padrao] || `em padrão ${minusc(a.padrao)}`}`;
      if (a.obs.trim()) t += ` (${minusc(a.obs.trim().replace(/\.$/, ""))})`;
      return t;
    });
    F.push(sens.length > 1
      ? "Sensibilidade — " + frases.join("; ") + "."
      : maiusc1(frases[0]) + ".");
  }

  /* marcha e equilíbrio */
  F.push(S.marcha === "Normal" ? "Marcha normal." : `Marcha ${minusc(S.marcha)}.`);
  if (S.marchaObs.trim()) F.push(maiusc1(S.marchaObs.trim().replace(/\.$/, "")) + ".");
  const eq = [];
  eq.push(S.romberg === "Não testado" ? "Romberg não testado" : `Romberg ${minusc(S.romberg)}`);
  eq.push(S.tandem === "Não testado" ? "marcha em tandem não testada" : `marcha em tandem ${minusc(S.tandem)}`);
  if (S.pull !== "Não testado") eq.push(`pull test ${minusc(S.pull)}`);
  F.push(maiusc1(juntar(eq)) + ".");
  const cerAlt = exProvasCereb.filter((p) => S[p.k] !== "Normal" && S[p.k] !== "Não testado");
  const cerNT = exProvasCereb.filter((p) => S[p.k] === "Não testado");
  if (!cerAlt.length && !cerNT.length) F.push("Provas cerebelares de membros sem dismetria ou disdiadococinesia.");
  else {
    const partes = [];
    if (cerAlt.length) partes.push(cerAlt.map((p) => `${minusc(p.lab)} ${minusc(concCereb(p, S[p.k]))}`).join("; "));
    if (cerNT.length) {
      const nt = cerNT.length > 1 ? "não testados" : cerNT[0].fem ? "não testada" : "não testado";
      partes.push(`${juntar(cerNT.map((p) => minusc(p.lab)))} ${nt}`);
    }
    F.push("Provas cerebelares — " + partes.join("; ") + ".");
  }
  if (S.equiObs.trim()) F.push(maiusc1(S.equiObs.trim().replace(/\.$/, "")) + ".");

  /* exame cefaliátrico — só entra no texto se tiver sido feito */
  if (S.cefFeito) {
    const V = S.cefPal;
    const doi = cefPontos.map((p) => {
      const vd = V[`${p.k}-d`] || 0, ve = V[`${p.k}-e`] || 0;
      if (!vd && !ve) return null;
      if (vd === ve) return `${minusc(p.lab)} ${vd}/3 bilateralmente`;
      if (vd && ve) return `${minusc(p.lab)} ${vd}/3 à direita e ${ve}/3 à esquerda`;
      return `${minusc(p.lab)} ${vd || ve}/3 à ${vd ? "direita" : "esquerda"}`;
    }).filter(Boolean);
    const repro = cefPontos.flatMap((p) =>
      ["d", "e"].filter((s) => S.cefRepro[`${p.k}-${s}`] && (V[`${p.k}-${s}`] || 0) > 0)
        .map((s) => `${minusc(p.lab)} à ${s === "d" ? "direita" : "esquerda"}`));

    let t = `Exame cefaliátrico — escore total de sensibilidade pericraniana ${ttsSoma(V)}/42 (ICHD-3)`;
    t += doi.length ? `. Dor à palpação em ${juntar(doi)}` : ". Sem dor à palpação dos pontos examinados";
    F.push(t + ".");
    if (repro.length) F.push(`A palpação de ${juntar(repro)} reproduziu a cefaleia habitual do paciente.`);

    const art = [];
    if (S.cefArtD !== "Normal") art.push(`${minusc(S.cefArtD)} à direita`);
    if (S.cefArtE !== "Normal") art.push(`${minusc(S.cefArtE)} à esquerda`);
    F.push(art.length
      ? `Artéria temporal superficial ${juntar(art)}.`
      : "Artérias temporais superficiais normais à palpação.");
    if (S.cefObs.trim()) F.push(maiusc1(S.cefObs.trim().replace(/\.$/, "")) + ".");
  }

  return "Exame neurológico. " + F.join(" ");
}

function Exame() {
  const [S, setS] = useState(exameInicial);
  const [sub, setSub] = useState("motor");
  const [ok, fire] = useCopyOk();
  const up = (patch) => setS((p) => ({ ...p, ...patch }));
  const setForca = (k, v) => setS((p) => ({ ...p, forca: { ...p.forca, [k]: v } }));
  const setRef = (k, v) => setS((p) => ({ ...p, ref: { ...p.ref, [k]: v } }));
  const setNC = (k, v) => setS((p) => ({ ...p, nc: { ...p.nc, [k]: v } }));
  const setNCTxt = (k, v) => setS((p) => ({ ...p, ncTxt: { ...p.ncTxt, [k]: v } }));
  /* ---- listas de achados no mapa: valem para sens e invol ---- */
  const mexe = (k, i, patch) => setS((p) => ({ ...p, [k]: p[k].map((a, j) => (j === i ? { ...a, ...patch } : a)) }));
  const liga = (k, novo) => (v) => setS((p) => ({
    ...p, [`${k}Lig`]: v,
    [k]: v && !p[k].length ? [novo()] : p[k],
    [`${k}Ativo`]: v && !p[k].length ? 0 : p[`${k}Ativo`],
  }));
  const add = (k, novo) => () => setS((p) => ({ ...p, [k]: [...p[k], novo()], [`${k}Ativo`]: p[k].length }));
  const tira = (k) => (i) => setS((p) => {
    const l = p[k].filter((_, j) => j !== i);
    return { ...p, [k]: l, [`${k}Ativo`]: Math.max(0, Math.min(p[`${k}Ativo`], l.length - 1)) };
  });
  /* cada região pertence a um achado só: marcar no achado ativo a tira dos outros */
  const toggleSite = (k) => (id) => setS((p) => {
    const at = p[`${k}Ativo`];
    const jaEra = !!p[k][at]?.sites[id];
    return {
      ...p,
      [k]: p[k].map((a, j) => {
        if (j === at) { const s = { ...a.sites }; if (jaEra) delete s[id]; else s[id] = true; return { ...a, sites: s }; }
        if (a.sites[id]) { const s = { ...a.sites }; delete s[id]; return { ...a, sites: s }; }
        return a;
      }),
    };
  });
  const toggleLista = (k, i, campo, m) => mexe(k, i, {
    [campo]: S[k][i][campo].includes(m) ? S[k][i][campo].filter((x) => x !== m) : [...S[k][i][campo], m],
  });

  /* ligar/desligar: sensAlt e involPres têm nomes próprios, herdados do texto */
  const ligaSens = (v) => setS((p) => ({
    ...p, sensAlt: v,
    sens: v && !p.sens.length ? [novoAchadoSens()] : p.sens,
    sensAtivo: v && !p.sens.length ? 0 : p.sensAtivo,
  }));
  const ligaInvol = (v) => setS((p) => ({
    ...p, involPres: v,
    invol: v && !p.invol.length ? [novoAchadoInvol()] : p.invol,
    involAtivo: v && !p.invol.length ? 0 : p.involAtivo,
  }));

  /* ---- exame cefaliátrico ---- */
  const [cefFoco, setCefFoco] = useState(null);
  const [cefVista, setCefVista] = useState("f");
  const cicloPonto = (id) => {
    setCefFoco(id);
    setS((p) => {
      const v = ((p.cefPal[id] || 0) + 1) % 4;
      const repro = { ...p.cefRepro };
      if (!v) delete repro[id];
      return { ...p, cefPal: { ...p.cefPal, [id]: v }, cefRepro: repro };
    });
  };
  const nomePonto = (id) => {
    const pt = cefPontos.find((x) => id && id.startsWith(`${x.k}-`));
    return pt ? `${pt.lab} ${id.endsWith("-d") ? "à direita" : "à esquerda"}` : "";
  };
  const setPonto = (id, v) => setS((p) => {
    const repro = { ...p.cefRepro };
    if (!v) delete repro[id];
    return { ...p, cefPal: { ...p.cefPal, [id]: v }, cefRepro: repro };
  });
  const toggleRepro = (id) => setS((p) => ({ ...p, cefRepro: { ...p.cefRepro, [id]: !p.cefRepro[id] } }));
  const zeraCef = () => up({ cefPal: Object.fromEntries(cefChaves.map((k) => [k, 0])), cefRepro: {}, cefArtD: "Normal", cefArtE: "Normal" });
  const tts = ttsSoma(S.cefPal);
  const cefDoloridos = cefChaves.filter((k) => S.cefPal[k] > 0);
  const artAlterada = S.cefArtD !== "Normal" || S.cefArtE !== "Normal";

  const soma = mrcSoma(S.forca);
  const naoNormal = (v, base) => v !== base && v !== "Não testado";
  const nAlt =
    ncList.filter((n) => S.nc[n.k] === "alt").length +
    exForca.filter((g) => S.forca[`${g.k}-d`] < 5 || S.forca[`${g.k}-e`] < 5).length +
    exReflexos.filter((r) => S.ref[`${r.k}-d`] !== 2 || S.ref[`${r.k}-e`] !== 2).length +
    (S.plantarD !== "Flexor" ? 1 : 0) + (S.plantarE !== "Flexor" ? 1 : 0) +
    (S.clonusD !== "Ausente" ? 1 : 0) + (S.clonusE !== "Ausente" ? 1 : 0) +
    (S.tonus !== "Normal" ? 1 : 0) + (S.trofismo !== "Preservado" ? 1 : 0) +
    (S.involPres ? S.invol.length : 0) +
    (S.sensAlt ? S.sens.length : 0) + (S.marcha !== "Normal" ? 1 : 0) +
    (naoNormal(S.romberg, "Negativo") ? 1 : 0) + (naoNormal(S.tandem, "Normal") ? 1 : 0) + (naoNormal(S.pull, "Normal") ? 1 : 0) +
    exProvasCereb.filter((p) => naoNormal(S[p.k], "Normal")).length +
    (S.cefFeito ? cefDoloridos.length + (S.cefArtD !== "Normal" ? 1 : 0) + (S.cefArtE !== "Normal" ? 1 : 0) : 0);

  const texto = textoExame(S);

  return (
    <div className="space-y-4">
      <ResultBar title="Exame neurológico" value={nAlt === 0 ? "Sem alterações" : `${nAlt} ${nAlt === 1 ? "achado" : "achados"}`}
        tone={nAlt === 0 ? "teal" : "amber"}
        note={nAlt === 0 ? "Tudo no padrão normal — marque abaixo só o que estiver alterado." : "O texto abaixo descreve apenas o que foge do normal."} />

      {/* sub-abas à esquerda a partir de telas pequenas; no celular voltam ao topo */}
      <div className="sm:flex sm:gap-3 sm:items-start">
        <nav className="flex gap-1.5 overflow-x-auto pb-1 sm:flex-col sm:overflow-visible sm:pb-0 sm:w-36 sm:shrink-0 sm:sticky sm:top-5">
          {exSubs.map(([k, lb]) => (
            <button key={k} onClick={() => setSub(k)}
              className={"px-3 py-1.5 rounded-lg text-[13px] font-semibold whitespace-nowrap border transition-colors sm:w-full sm:text-left sm:whitespace-normal " +
                (sub === k ? "bg-teal-600 border-teal-600 text-white" : "bg-white border-slate-200 text-slate-600 hover:border-teal-300")}>
              {lb}
            </button>
          ))}
        </nav>

        <div className="flex-1 min-w-0 space-y-4 mt-3 sm:mt-0">
      {sub === "motor" && (
        <div className="space-y-3">
          <Secao titulo="Trofismo e tônus" nota="Os movimentos involuntários têm sub-aba própria, com território no mapa.">
            <div className="space-y-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Tônus</div>
                <EscolhaUnica value={S.tonus} onChange={(v) => up({ tonus: v })} opts={exTonus} normal="Normal" grid />
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Trofismo</div>
                <EscolhaUnica value={S.trofismo} onChange={(v) => up({ trofismo: v })} opts={exTrofismo} normal="Preservado" grid />
              </div>
              <CampoTexto value={S.motorObs} onChange={(v) => up({ motorObs: v })}
                ph="Observação do exame motor — ex.: atrofia de primeiro interósseo dorsal à direita" />
            </div>
          </Secao>

          <Secao titulo="Força — escala MRC (0 a 5)" nota="Os seis grupos marcados com ponto entram no MRC-SUM.">
            <Legenda itens={mrcLegenda} />
            {exSegmentos.map((seg) => (
              <div key={seg} className="mb-1">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-teal-700 mt-2 mb-0.5">{seg}</div>
                {exForca.filter((g) => g.seg === seg).map((g) => (
                  <ParLados key={g.k} nome={g.lab}
                    lab={<>{g.lab}{g.mrc && <span className="text-teal-600 font-bold"> •</span>}</>}
                    opts={n0a5} normal={5}
                    vd={S.forca[`${g.k}-d`]} ve={S.forca[`${g.k}-e`]}
                    onD={(v) => setForca(`${g.k}-d`, v)} onE={(v) => setForca(`${g.k}-e`, v)} />
                ))}
              </div>
            ))}
          </Secao>

          <Secao titulo="Reflexos profundos">
            <Legenda itens={refLegenda} />
            {exReflexos.map((r) => (
              <ParLados key={r.k} lab={r.lab} nome={r.lab} opts={n0a4} labels={refLabels} normal={2}
                vd={S.ref[`${r.k}-d`]} ve={S.ref[`${r.k}-e`]}
                onD={(v) => setRef(`${r.k}-d`, v)} onE={(v) => setRef(`${r.k}-e`, v)} />
            ))}
          </Secao>

          <Secao titulo="Cutâneo-plantar e clônus">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Cutâneo-plantar D</div>
                <EscolhaUnica value={S.plantarD} onChange={(v) => up({ plantarD: v })} opts={exPlantar} normal="Flexor" />
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Cutâneo-plantar E</div>
                <EscolhaUnica value={S.plantarE} onChange={(v) => up({ plantarE: v })} opts={exPlantar} normal="Flexor" />
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Clônus aquileu D</div>
                <EscolhaUnica value={S.clonusD} onChange={(v) => up({ clonusD: v })} opts={exClonus} normal="Ausente" />
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Clônus aquileu E</div>
                <EscolhaUnica value={S.clonusE} onChange={(v) => up({ clonusE: v })} opts={exClonus} normal="Ausente" />
              </div>
            </div>
          </Secao>
        </div>
      )}

      {sub === "nc" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2.5">
            <span className="text-[13px] text-slate-600">Todos começam como normais.</span>
            <button onClick={() => up({ nc: {}, ncTxt: {} })}
              className="px-2.5 py-1 rounded-lg text-[12px] font-semibold border border-slate-200 text-slate-600 hover:border-teal-300">
              Voltar tudo ao normal
            </button>
          </div>
          {ncList.map((n) => {
            const est = S.nc[n.k] || "ok";
            return (
              <div key={n.k} className="rounded-xl border border-slate-200 bg-white p-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-slate-800">{n.lab}</div>
                    <p className="text-[11px] text-slate-400 leading-snug mt-0.5">{n.hint}</p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    {[["ok", "Normal"], ["alt", "Alterado"], ["nt", "Não testado"]].map(([v, lb]) => (
                      <button key={v} onClick={() => setNC(n.k, v)}
                        className={"px-2 py-1 rounded-lg text-[11px] font-semibold border transition-colors " +
                          (est === v
                            ? (v === "alt" ? "bg-amber-500 border-amber-500 text-white" : "bg-slate-600 border-slate-600 text-white")
                            : "bg-white border-slate-200 text-slate-500 hover:border-teal-300")}>
                        {lb}
                      </button>
                    ))}
                  </div>
                </div>
                {est === "alt" && (
                  <div className="mt-2">
                    <CampoTexto value={S.ncTxt[n.k] || ""} onChange={(v) => setNCTxt(n.k, v)}
                      ph="O que foi encontrado — ex.: paresia facial central à esquerda" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {sub === "invol" && (
        <div className="space-y-3">
          <Secao titulo="Movimentos involuntários">
            <EscolhaUnica value={S.involPres ? "Presentes" : "Ausentes"}
              onChange={(v) => ligaInvol(v === "Presentes")}
              opts={["Ausentes", "Presentes"]} normal="Ausentes" />
          </Secao>

          {S.involPres && (
            <AchadosMapa
              lista={S.invol} ativo={S.involAtivo} setAtivo={(i) => up({ involAtivo: i })}
              onAdd={add("invol", novoAchadoInvol)} onRemove={tira("invol")}
              onLimpar={(i) => mexe("invol", i, { sites: {} })}
              toggleSite={toggleSite("invol")}
              nome="Movimento" rotuloAdd="+ Outro movimento, em outro território"
              nota="Toque nas regiões onde o movimento selecionado aparece. Cada região pertence a um movimento só — tocar nela de novo, com outro movimento ativo, transfere a região."
              resumo={(a) => minusc(a.tipo)}
              dica="Use mais de um quando houver padrões distintos no mesmo paciente — tremor de repouso nas mãos e distonia cervical, por exemplo."
              campos={(a, i) => (
                <>
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Tipo</div>
                    <EscolhaUnica value={a.tipo} onChange={(v) => mexe("invol", i, { tipo: v })} opts={exInvolTipos} />
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Intensidade</div>
                    <EscolhaUnica value={a.intensidade} onChange={(v) => mexe("invol", i, { intensidade: v })} opts={exInvolIntens} grid />
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Como se comporta</div>
                    <div className="grid sm:grid-cols-2 gap-1.5">
                      {exInvolCarac.map(([m]) => (
                        <CheckChip key={m} checked={a.carac.includes(m)} onToggle={() => toggleLista("invol", i, "carac", m)}>{m}</CheckChip>
                      ))}
                    </div>
                  </div>
                  <CampoTexto value={a.obs} onChange={(v) => mexe("invol", i, { obs: v })} rows={2}
                    ph="Detalhe deste movimento — ex.: frequência de 4 a 6 Hz, assimétrico, com fenômeno de reemergência" />
                </>
              )} />
          )}
        </div>
      )}

      {sub === "sens" && (
        <div className="space-y-3">
          <Secao titulo="Sensibilidade">
            <EscolhaUnica value={S.sensAlt ? "Há alteração" : "Preservada em todas as modalidades"}
              onChange={(v) => ligaSens(v === "Há alteração")}
              opts={["Preservada em todas as modalidades", "Há alteração"]} normal="Preservada em todas as modalidades" />
          </Secao>

          {S.sensAlt && (
            <AchadosMapa
              lista={S.sens} ativo={S.sensAtivo} setAtivo={(i) => up({ sensAtivo: i })}
              onAdd={add("sens", novoAchadoSens)} onRemove={tira("sens")}
              onLimpar={(i) => mexe("sens", i, { sites: {} })}
              toggleSite={toggleSite("sens")}
              nome="Achado sensitivo" rotuloAdd="+ Outro achado, com território ou padrão diferente"
              nota="Toque nas regiões do achado selecionado abaixo. Cada região pertence a um achado só — tocar nela de novo, com outro achado ativo, transfere a região. Os lados são sempre os do paciente."
              resumo={(a) => minusc(a.tipo)}
              dica="Use mais de um achado quando os territórios não se explicam pelo mesmo mecanismo — mononeuropatia múltipla, uma polineuropatia somada a uma radiculopatia, ou modalidades dissociadas em regiões diferentes."
              campos={(a, i) => (
                <>
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Tipo</div>
                    <EscolhaUnica value={a.tipo} onChange={(v) => mexe("sens", i, { tipo: v })} opts={exTipoSens} grid />
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Modalidades</div>
                    <div className="grid sm:grid-cols-2 gap-1.5">
                      {exModalidades.map((m) => (
                        <CheckChip key={m} checked={a.modal.includes(m)} onToggle={() => toggleLista("sens", i, "modal", m)}>{m}</CheckChip>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Padrão</div>
                    <EscolhaUnica value={a.padrao} onChange={(v) => mexe("sens", i, { padrao: v })} opts={exPadroes} normal="Não especificado" grid />
                  </div>
                  <CampoTexto value={a.obs} onChange={(v) => mexe("sens", i, { obs: v })} rows={2}
                    ph="Detalhe deste achado — ex.: nível sensitivo em T6, com preservação da propriocepção" />
                </>
              )} />
          )}
        </div>
      )}

      {sub === "marcha" && (
        <div className="space-y-3">
          <Secao titulo="Marcha" nota="Peça alguns metros de ida e volta, observando base, passo, giro e balanço dos braços.">
            <EscolhaUnica value={S.marcha} onChange={(v) => up({ marcha: v })} opts={exMarchas} normal="Normal" />
            <div className="mt-2">
              <CampoTexto value={S.marchaObs} onChange={(v) => up({ marchaObs: v })}
                ph="Observação — ex.: usa bengala, com dois episódios de congelamento no giro" />
            </div>
          </Secao>

          <Secao titulo="Equilíbrio">
            <div className="space-y-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
                  Romberg <span className="normal-case font-normal text-slate-400">— em pé, pés juntos, olhos fechados por 30 s</span>
                </div>
                <EscolhaUnica value={S.romberg} onChange={(v) => up({ romberg: v })} opts={exRomberg} normal="Negativo" />
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Marcha em tandem</div>
                <EscolhaUnica value={S.tandem} onChange={(v) => up({ tandem: v })} opts={exTandem} normal="Normal" grid />
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
                  Pull test <span className="normal-case font-normal text-slate-400">— puxão firme pelos ombros, avisando antes</span>
                </div>
                <EscolhaUnica value={S.pull} onChange={(v) => up({ pull: v })} opts={exPull} normal="Normal" />
              </div>
            </div>
          </Secao>

          <Secao titulo="Provas cerebelares de membros">
            <div className="space-y-3">
              {exProvasCereb.map((p) => (
                <div key={p.k}>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">{p.lab}</div>
                  <EscolhaUnica value={S[p.k]} onChange={(v) => up({ [p.k]: v })} opts={exCereb} normal="Normal" grid />
                </div>
              ))}
              <CampoTexto value={S.equiObs} onChange={(v) => up({ equiObs: v })}
                ph="Observação — ex.: nistagmo horizontal no olhar extremo à esquerda" />
            </div>
          </Secao>
        </div>
      )}

      {sub === "cef" && (
        <div className="space-y-3">
          <Secao titulo="Exame cefaliátrico"
            nota="Palpação dos pontos pericranianos. Fica fora do texto do exame enquanto não for marcado como realizado.">
            <EscolhaUnica value={S.cefFeito ? "Realizado" : "Não realizado"}
              onChange={(v) => up({ cefFeito: v === "Realizado" })}
              opts={["Não realizado", "Realizado"]} normal="Não realizado" grid />
          </Secao>

          {S.cefFeito && (
            <>
              <ResultBar title="Sensibilidade pericraniana" value={`${tts}`} suffix="/42"
                tone={tts === 0 ? "teal" : "amber"}
                note="Soma dos sete músculos pericranianos da ICHD-3, de cada lado, de 0 a 3. A classificação não fixa um ponto de corte: o subtipo com sensibilidade pericraniana depende do aumento à palpação." />

              <Secao titulo="Onde dói"
                nota="Cada toque no ponto avança a nota: 0 → 1 → 2 → 3 → 0. Os pontos de contorno tracejado não entram no escore da ICHD-3. Os lados são sempre os do paciente.">
                <Legenda itens={cefLegenda} />
                {/* uma vista de cada vez, para o desenho ocupar a largura toda */}
                <div className="flex gap-1.5 mb-2 overflow-x-auto pb-0.5">
                  {cefVistas.map(([k, lb]) => (
                    <button key={k} onClick={() => setCefVista(k)}
                      className={"px-3 py-1.5 rounded-lg text-[12px] font-semibold whitespace-nowrap border transition-colors " +
                        (cefVista === k ? "bg-teal-600 border-teal-600 text-white" : "bg-white border-slate-200 text-slate-600 hover:border-teal-300")}>
                      {lb}
                    </button>
                  ))}
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-2">
                  <CabecaFig vista={cefVista} valores={S.cefPal} onPonto={cicloPonto} />
                </div>
                <div className="mt-2 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-[12px] text-slate-600">
                  {cefFoco
                    ? <><b className="text-slate-800">{nomePonto(cefFoco)}</b> — {cefGraus[S.cefPal[cefFoco] || 0]}</>
                    : "Toque num ponto para ver qual é e graduar a dor."}
                </div>
                <div className="flex items-center justify-between gap-2 mt-2">
                  <span className="text-[11px] text-slate-500">
                    {cefDoloridos.length ? `${cefDoloridos.length} ponto(s) doloroso(s)` : "Nenhum ponto doloroso"}
                  </span>
                  <button onClick={zeraCef}
                    className="px-2.5 py-1 rounded-lg text-[12px] font-semibold border border-slate-200 text-slate-600 hover:border-teal-300">
                    Limpar a palpação
                  </button>
                </div>
              </Secao>

              <Secao titulo="Ponto a ponto"
                nota="Os sete marcados com ponto são os da ICHD-3 e somam o escore; os demais são do exame da cefaleia e ficam de fora dele.">
                {cefPontos.map((pt) => (
                  <ParLados key={pt.k} nome={pt.lab}
                    lab={<>{pt.lab}{pt.tts && <span className="text-teal-600 font-bold"> •</span>}</>}
                    opts={n0a3} normal={0}
                    vd={S.cefPal[`${pt.k}-d`]} ve={S.cefPal[`${pt.k}-e`]}
                    onD={(v) => setPonto(`${pt.k}-d`, v)} onE={(v) => setPonto(`${pt.k}-e`, v)} />
                ))}
              </Secao>

              {cefDoloridos.length > 0 && (
                <Secao titulo="Reproduz a cefaleia habitual?"
                  nota="Marque os pontos cuja palpação despertou a mesma dor de que o paciente se queixa — é o que separa um ponto apenas sensível de um ponto relevante.">
                  <div className="grid sm:grid-cols-2 gap-1.5">
                    {cefDoloridos.map((k) => {
                      const pt = cefPontos.find((x) => k.startsWith(`${x.k}-`));
                      const lado = k.endsWith("-d") ? "D" : "E";
                      return (
                        <CheckChip key={k} checked={!!S.cefRepro[k]} onToggle={() => toggleRepro(k)}>
                          {`${pt.lab} ${lado} (${S.cefPal[k]}/3)`}
                        </CheckChip>
                      );
                    })}
                  </div>
                </Secao>
              )}

              <Secao titulo="Artéria temporal superficial"
                nota="Palpe à frente do trago e no trajeto sobre a têmpora, comparando os dois lados.">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Direita</div>
                    <EscolhaUnica value={S.cefArtD} onChange={(v) => up({ cefArtD: v })} opts={cefArteria} normal="Normal" />
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Esquerda</div>
                    <EscolhaUnica value={S.cefArtE} onChange={(v) => up({ cefArtE: v })} opts={cefArteria} normal="Normal" />
                  </div>
                </div>
                {artAlterada && (
                  <div className="mt-2 flex gap-2 rounded-lg border border-amber-300 bg-amber-50 p-2.5">
                    <AlertTriangle size={15} className="shrink-0 text-amber-600 mt-0.5" />
                    <p className="text-[12px] text-amber-900 leading-relaxed">
                      Artéria temporal alterada em paciente acima de 50 anos levanta arterite de células gigantes —
                      vale provas de atividade inflamatória e avaliação de urgência pelo risco visual.
                    </p>
                  </div>
                )}
              </Secao>

              <Secao titulo="Observação">
                <CampoTexto value={S.cefObs} onChange={(v) => up({ cefObs: v })} rows={2}
                  ph="Ex.: estalido e desvio mandibular à abertura, dor à mobilização cervical, sem rigidez de nuca" />
              </Secao>
            </>
          )}
        </div>
      )}

      {sub === "mrc" && (
        <div className="space-y-3">
          <ResultBar title="MRC-SUM" value={`${soma}`} suffix="/60"
            tone={soma >= 48 ? "teal" : soma >= 36 ? "amber" : "red"}
            note={soma >= 48 ? "Dentro da faixa esperada (corte habitual: 48)"
              : soma >= 36 ? "Abaixo de 48 — fraqueza generalizada significativa"
              : "Abaixo de 36 — fraqueza grave"} />
          <Secao titulo="Como é somado"
            nota="Seis grupos musculares de cada lado, cada um de 0 a 5, totalizando 60. É o escore usado para fraqueza adquirida na UTI e no seguimento de polineuropatias; o corte habitual é 48.">
            <Legenda itens={mrcLegenda} />
            {exForca.filter((g) => g.mrc).map((g) => (
              <ParLados key={g.k} lab={g.lab} nome={g.lab} opts={n0a5} normal={5}
                vd={S.forca[`${g.k}-d`]} ve={S.forca[`${g.k}-e`]}
                onD={(v) => setForca(`${g.k}-d`, v)} onE={(v) => setForca(`${g.k}-e`, v)} />
            ))}
            <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
              São os mesmos valores da aba Motor — mudar aqui muda lá, e vice-versa.
            </p>
          </Secao>
          <div className="grid grid-cols-2 gap-2">
            {[["Direito", "d"], ["Esquerdo", "e"]].map(([lb, s]) => (
              <div key={s} className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="text-[11px] uppercase tracking-wide text-slate-500">Lado {lb.toLowerCase()}</div>
                <div className="text-xl font-bold text-slate-800">
                  {exForca.filter((g) => g.mrc).reduce((a, g) => a + S.forca[`${g.k}-${s}`], 0)}
                  <span className="text-sm font-medium text-slate-400">/30</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

          <CopyBlock text={texto} ok={ok} onCopy={() => fire(texto)} onReset={() => setS(exameInicial())} />
        </div>
      </div>
    </div>
  );
}

/* ================= RELATÓRIO CONSOLIDADO =================
   Monta um texto único a partir das escalas preenchidas na sessão.
   Tudo por regra: o mesmo preenchimento gera sempre o mesmo texto. */
function montarRelatorio(p, d) {
  const sec = [];
  const nome = p.nome?.trim() || "Paciente não identificado";
  const ident = [nome, p.idade ? `${p.idade} anos` : null].filter(Boolean).join(", ");
  sec.push(["Identificação", `${ident}.${p.data ? ` Avaliação em ${fmtData(p.data)}.` : ""}`]);

  const achados = [];

  if (d.meem) {
    const m = d.meem;
    let t = `Mini-Exame do Estado Mental (MEEM): ${m.total}/30 pontos.`;
    if (m.corte !== null) t += ` Escolaridade ${minusc(m.escolaridade)} (corte ${m.corte}): ${m.abaixo ? "abaixo" : "dentro"} do esperado.`;
    else t += " Escolaridade não informada; corte clássico 24.";
    t += ` Por domínio: ${m.dominios.map(([n, v, mx]) => `${minusc(n)} ${v}/${mx}`).join(", ")}.`;
    if (m.usouMundo) t += ` Em atenção e cálculo valeu a ${m.acTarefa} (subtração ${m.acSub}/5, MUNDO ${m.acMundo}/5).`;
    achados.push(t);
  }

  if (d.bbrc) {
    const b = d.bbrc;
    let t = `Bateria Breve de Rastreio Cognitivo (BBRC), escolaridade ${minusc(b.escolaridade)}: ` +
      `${b.alterados} de 7 subtestes alterados${b.faltam ? ` (${b.faltam} não aplicado(s))` : ""} — ${minusc(b.interp)}.`;
    const aplicados = b.subs.filter((x) => x[4]);
    if (aplicados.length) t += ` Por subteste: ${aplicados.map(([n, v, u]) => `${minusc(n)} ${v}${u}`).join(", ")}.`;
    achados.push(t);
    /* o laudo da BBRC entra sem a 1a frase (já resumida acima) e sem a última (vira a Observação) */
    const meio = (b.laudo || []).slice(1, -1).join(" ");
    if (meio) achados.push(meio);
  }

  if (d.cdr) {
    const c = d.cdr;
    achados.push(
      `Clinical Dementia Rating (CDR): CDR global ${dec(c.global)} — ${minusc(c.label)}. ` +
      `Soma das caixas (CDR-SOB) ${dec(c.sob)}/18. ` +
      `Por domínio: ${c.dominios.map(([n, v]) => `${minusc(n)} ${dec(v)}`).join(", ")}.`
    );
  }

  if (achados.length) sec.push(["Instrumentos aplicados", achados.join("\n\n")]);

  /* síntese: cruza o que foi preenchido */
  const s = [];
  const cdrG = d.cdr?.global;
  const meemAlt = d.meem && d.meem.total > 0 && d.meem.abaixo;
  const bbrcAlt = d.bbrc && d.bbrc.alterados > 0;

  if (cdrG !== undefined) {
    if (cdrG === 0) s.push("O CDR não caracterizou síndrome demencial no momento da avaliação.");
    else if (cdrG === 0.5) s.push("O CDR situa o quadro em demência questionável / comprometimento cognitivo leve.");
    else s.push(`O CDR caracteriza ${minusc(d.cdr.label)}, com repercussão funcional já documentável pela entrevista.`);
  }
  if (meemAlt && bbrcAlt) s.push("MEEM e BBRC são concordantes em apontar desempenho abaixo do esperado para a escolaridade.");
  else if (meemAlt) s.push("O MEEM ficou abaixo do corte para a escolaridade informada.");
  else if (bbrcAlt) s.push("A BBRC mostrou subtestes alterados.");

  /* discordâncias entre instrumentos são informação clínica, não erro */
  if (d.meem && d.cdr && !d.meem.abaixo && cdrG >= 1)
    s.push("O MEEM ficou dentro do esperado apesar de CDR ≥ 1: o MEEM perde sensibilidade em escolaridade alta, e a discrepância reforça o peso da avaliação funcional.");
  if (d.meem && d.cdr && d.meem.abaixo && cdrG === 0)
    s.push("O MEEM ficou abaixo do corte sem repercussão funcional no CDR: considerar baixa escolaridade, déficit sensorial, humor ou outras causas de baixo desempenho no teste.");
  if (d.bbrc && d.bbrc.laudo?.length) {
    const arm = d.bbrc.laudo.find((f) => f.includes("armazenamento") || f.includes("recuperação espontânea"));
    if (arm) s.push(arm);
  }
  if (s.length) sec.push(["Síntese", s.join(" ")]);

  sec.push(["Observação",
    "Os instrumentos acima são de rastreio e não fecham diagnóstico isoladamente. " +
    "A interpretação deve ser integrada à história clínica, à funcionalidade relatada pelo acompanhante e ao restante do exame neurológico."]);
  return sec;
}

const relatEscalas = [["meem", "MEEM"], ["bbrc", "BBRC"], ["cdr", "CDR"]];

function Relatorio() {
  const p = useContext(PacienteCtx);
  const d = useContext(DadosCtx);
  const [ok, fire] = useCopyOk();
  const sec = montarRelatorio(p, d);
  const preenchidas = relatEscalas.filter(([k]) => d[k]);
  const texto = "RELATÓRIO DE AVALIAÇÃO COGNITIVA\n\n" +
    sec.map(([t, c]) => `${t.toUpperCase()}\n${c}`).join("\n\n");

  return (
    <>
    <div className="space-y-4 print:hidden">
      <ResultBar title="Escalas no relatório" value={`${preenchidas.length}`} suffix={`/${relatEscalas.length}`}
        tone={preenchidas.length ? "teal" : "slate"}
        note={preenchidas.length ? preenchidas.map(([, n]) => n).join(" · ") : "Preencha MEEM, BBRC ou CDR para montar o relatório"} />

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
        O relatório junta o que você preencheu nesta sessão e escreve um texto único, pronto para colar no prontuário,
        no relatório do ambulatório ou nos formulários do DOSUS. É gerado por regras, aqui no navegador: o mesmo
        preenchimento produz sempre o mesmo texto, e nada é enviado para fora.
      </div>

      <div className="grid grid-cols-3 gap-2">
        {relatEscalas.map(([k, n]) => (
          <div key={k} className={"rounded-lg border px-2 py-2 text-center " + (d[k] ? "border-teal-300 bg-teal-50" : "border-slate-200 bg-white")}>
            <div className={"text-sm font-bold " + (d[k] ? "text-teal-700" : "text-slate-300")}>{n}</div>
            <div className="text-[10px] text-slate-400">{d[k] ? "incluída" : "não preenchida"}</div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-3">
        {sec.map(([t, c]) => (
          <div key={t}>
            <div className="text-xs font-bold uppercase tracking-wide text-teal-700 mb-1">{t}</div>
            {c.split("\n\n").map((par, i) => (
              <p key={i} className="text-xs text-slate-700 leading-relaxed mb-1.5 last:mb-0">{par}</p>
            ))}
          </div>
        ))}
      </div>

      <CopyBlock text={texto} ok={ok} onCopy={() => fire(texto)} onReset={() => {}} />
      <BotaoImprimir />
    </div>

    <div className="hidden print:block text-black">
      <FichaCabecalho titulo="Relatório de avaliação cognitiva" />
      <div className="space-y-3">
        {sec.filter(([t]) => t !== "Identificação").map(([t, c]) => (
          <div key={t}>
            <div className="text-[10px] font-bold uppercase tracking-wide border-b border-black mb-1">{t}</div>
            {c.split("\n\n").map((par, i) => (
              <p key={i} className="text-[11px] leading-relaxed mb-1 text-justify">{par}</p>
            ))}
          </div>
        ))}
      </div>
      <FichaRodape />
    </div>
    </>
  );
}

/* ================= APP ================= */
const tabs = [
  { id: "relatorio", label: "Relatório", icon: FileText, comp: Relatorio },
  { id: "exame", label: "Exame neuro", icon: PersonStanding, comp: Exame },
  { id: "meem", label: "MEEM", icon: Brain, comp: MEEM },
  { id: "bbrc", label: "BBRC", icon: Images, comp: BBRC },
  { id: "updrs", label: "UPDRS Motor", icon: Activity, comp: UPDRS },
  { id: "cdr", label: "CDR", icon: ClipboardList, comp: CDR },
  { id: "mgadl", label: "MG-ADL", icon: Stethoscope, comp: MGADL },
  { id: "enxaqueca", label: "Enxaqueca", icon: Zap, comp: Migraine },
  { id: "fibro", label: "Fibromialgia", icon: Flame, comp: Fibro },
  { id: "phq9", label: "PHQ-9", icon: CloudRain, comp: PHQ9 },
  { id: "gad7", label: "GAD-7", icon: HeartPulse, comp: GAD7 },
  { id: "gds15", label: "GDS-15", icon: Users, comp: GDS15 },
];

export default function App() {
  const [tab, setTab] = useState("meem");
  const [pac, setPac] = useState({ nome: "", idade: "", data: hojeISO() });
  const [pacAberto, setPacAberto] = useState(false);
  const [dados, setDados] = useState({});
  const Active = tabs.find((t) => t.id === tab).comp;
  const setP = (k, v) => setPac((p) => ({ ...p, [k]: v }));
  const publicar = useCallback((id, d) => {
    setDados((prev) => (JSON.stringify(prev[id]) === JSON.stringify(d) ? prev : { ...prev, [id]: d }));
  }, []);
  return (
    <PacienteCtx.Provider value={pac}>
    <RelatorioCtx.Provider value={publicar}>
    <DadosCtx.Provider value={dados}>
    <div className="min-h-screen bg-slate-100 text-slate-900 print:bg-white">
      <div className="max-w-4xl mx-auto px-3 py-5 print:max-w-none print:p-0">
        <header className="mb-4 flex items-center gap-2 print:hidden">
          <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center"><Brain size={20} /></div>
          <div>
            <h1 className="text-xl font-bold text-slate-800 leading-none">NeuroCalc</h1>
            <p className="text-sm text-slate-500">Escalas neurológicas — funciona offline</p>
          </div>
        </header>

        {/* identificação do paciente — usada nas fichas impressas */}
        <div className="mb-4 print:hidden">
          <button onClick={() => setPacAberto((o) => !o)}
            className="w-full flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 hover:border-teal-300 transition-colors">
            <span className="flex items-center gap-2 text-sm text-slate-600 min-w-0 truncate">
              <User size={15} className="shrink-0 text-slate-400" />
              {pac.nome ? <b className="text-slate-800 truncate">{pac.nome}{pac.idade ? `, ${pac.idade} anos` : ""}</b>
                        : "Identificação do paciente — para as fichas impressas"}
            </span>
            <span className="text-xs text-slate-400 shrink-0">{pacAberto ? "fechar" : "editar"}</span>
          </button>
          {pacAberto && (
            <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_6rem_9rem] rounded-xl border border-slate-200 bg-white p-3">
              {[["nome", "Nome do paciente", "text"], ["idade", "Idade", "number"], ["data", "Data da avaliação", "date"]].map(([k, lb, tp]) => (
                <label key={k} className="block">
                  <span className="block text-[11px] text-slate-500 mb-1">{lb}</span>
                  <input type={tp} value={pac[k]} onChange={(e) => setP(k, e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-teal-400 outline-none" />
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-4 items-start">
          {/* menu lateral — a partir de telas médias */}
          <nav className="hidden md:flex flex-col gap-1 w-44 shrink-0 sticky top-5 print:hidden">
            {tabs.map((t) => {
              const Icon = t.icon; const sel = t.id === tab;
              return (
                <button key={t.id} onClick={() => setTab(t.id)}
                  className={"flex items-center gap-2 w-full px-3 py-2 rounded-xl text-sm font-semibold text-left border transition-colors " +
                    (sel ? "bg-teal-600 border-teal-600 text-white shadow-sm" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-teal-300")}>
                  <Icon size={16} className="shrink-0" />
                  <span className="truncate">{t.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex-1 min-w-0 max-w-2xl print:max-w-none">
            {/* no celular o menu continua no topo, rolando na horizontal */}
            <div className="flex md:hidden gap-1.5 mb-4 overflow-x-auto pb-1 print:hidden">
              {tabs.map((t) => {
                const Icon = t.icon; const sel = t.id === tab;
                return (
                  <button key={t.id} onClick={() => setTab(t.id)}
                    className={"flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold whitespace-nowrap border transition-colors " +
                      (sel ? "bg-teal-600 border-teal-600 text-white shadow-sm" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50")}>
                    <Icon size={16} /> {t.label}
                  </button>
                );
              })}
            </div>
            <main><Active /></main>
            <footer className="mt-6 text-[11px] text-slate-400 leading-relaxed border-t border-slate-200 pt-3 print:hidden">
              Ferramenta de apoio à pontuação — não substitui o julgamento clínico nem as escalas oficiais.
              As descrições são resumos próprios. O UPDRS segue a estrutura clássica de 108 pontos.
              O MDS-UPDRS é protegido por direitos autorais (MDS) — uso institucional pode exigir permissão.
              Escore 4D: Pasqualetti et al., <i>Cephalalgia</i> 2025;45(12). FiRST: Perrot et al., <i>Pain</i> 2010;150:250-6.
              Critérios de fibromialgia: revisão de 2016 de Wolfe et al., <i>Semin Arthritis Rheum</i> 2016;46:319-29.
          BBRC: Nitrini et al.; pontos de corte conforme Smid et al., <i>Dement Neuropsychol</i> 2022;16(3 Supl 1):1-17.
            </footer>
          </div>
        </div>
      </div>
    </div>
    </DadosCtx.Provider>
    </RelatorioCtx.Provider>
    </PacienteCtx.Provider>
  );
}
