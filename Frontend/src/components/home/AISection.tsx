'use client';

import { useChatStore } from '@/store/chatStore';

// ─── Données ──────────────────────────────────────────────────────────────────

const SUGGESTED_QUESTIONS = [
  'Quels projets as-tu fait avec FastAPI ?',
  "Comment tu as géré l'auth dans tes projets ?",
  'Quelles sont tes compétences en IA / RAG ?',
] as const;

// ─── Conversation factice pour la preview ─────────────────────────────────────

const PREVIEW_MESSAGES = [
  {
    role: 'user' as const,
    content: 'Quels projets as-tu fait avec FastAPI ?',
  },
  {
    role: 'assistant' as const,
    content:
      "J'ai développé 3 projets avec FastAPI. Le plus récent, ce portfolio, expose une API REST avec les routes /projects, /skills et /chat. Ce dernier endpoint utilise pgvector pour une recherche vectorielle dans ma base de connaissances, puis passe le contexte à un LLM pour générer des réponses précises — c'est le RAG en action !",
  },
] as const;

// ─── Preview statique du chat ─────────────────────────────────────────────────

function StaticChatPreview() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none w-full overflow-hidden rounded-2xl border border-white/10 bg-gray-950 shadow-2xl shadow-indigo-950/50"
    >
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white">
            <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
              <path d="M10 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM1.49 15.326a.78.78 0 0 1-.358-.442 3 3 0 0 1 4.308-3.516 6.484 6.484 0 0 0-1.905 3.959c-.023.222-.014.442.025.654a4.97 4.97 0 0 1-2.07-.655ZM16.44 15.98a4.97 4.97 0 0 0 2.07-.654.78.78 0 0 0 .357-.442 3 3 0 0 0-4.308-3.517 6.484 6.484 0 0 1 1.907 3.96 2.32 2.32 0 0 1-.026.654ZM18 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM5.304 16.19a.844.844 0 0 1-.277-.71 5 5 0 0 1 9.947 0 .843.843 0 0 1-.277.71A6.975 6.975 0 0 1 10 18a6.974 6.974 0 0 1-4.696-1.81Z" />
            </svg>
          </span>
          <div>
            <p className="text-sm font-semibold text-white">Assistant IA</p>
            <p className="flex items-center gap-1.5 text-[10px] text-indigo-200">
              <span className="inline-block h-1.5 w-1.5 animate-ping rounded-full bg-green-400 opacity-75" />
              En ligne · Propulsé par RAG
            </p>
          </div>
        </div>
        {/* Pastilles déco */}
        <div className="flex gap-1.5 opacity-50">
          <span className="h-2.5 w-2.5 rounded-full bg-white/40" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/40" />
        </div>
      </div>

      {/* ── Messages ───────────────────────────────────────────────────── */}
      <div className="space-y-3 p-4 text-sm">
        {PREVIEW_MESSAGES.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                msg.role === 'user'
                  ? 'rounded-br-sm bg-indigo-600 text-white'
                  : 'rounded-bl-sm bg-gray-800 text-gray-200'
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}

        {/* Indicateur "en train de répondre" */}
        <div className="flex justify-start">
          <div className="rounded-2xl rounded-bl-sm bg-gray-800 px-4 py-3">
            <span className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-500"
                  style={{ animationDelay: `${i * 150}ms` }}
                />
              ))}
            </span>
          </div>
        </div>
      </div>

      {/* ── Fausse zone de saisie ──────────────────────────────────────── */}
      <div className="flex items-center gap-2 border-t border-white/5 p-3">
        <div className="flex-1 rounded-xl border border-gray-700 bg-gray-800 px-4 py-2.5 text-sm text-gray-500 select-none">
          Pose ta question…
        </div>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 opacity-40">
          <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 translate-x-[1px] text-white">
            <path d="M3.105 2.288a.75.75 0 0 0-.826.95l1.414 4.926A1.5 1.5 0 0 0 5.135 9.25h6.115a.75.75 0 0 1 0 1.5H5.135a1.5 1.5 0 0 0-1.442 1.086l-1.414 4.926a.75.75 0 0 0 .826.95 28.897 28.897 0 0 0 15.293-7.154.75.75 0 0 0 0-1.115A28.897 28.897 0 0 0 3.105 2.288Z" />
          </svg>
        </div>
      </div>
    </div>
  );
}

// ─── Section principale ───────────────────────────────────────────────────────

export default function AISection() {
  const { openChat } = useChatStore();

  return (
    <section
      aria-labelledby="ai-section-heading"
      className="relative overflow-hidden bg-gray-900"
    >
      {/* ── Décorations de fond ──────────────────────────────────────────── */}
      <div className="pointer-events-none absolute inset-0 -z-0" aria-hidden="true">
        {/* Blobs lumineux */}
        <div className="absolute left-1/4 top-0 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-600/15 blur-3xl" />
        <div className="absolute bottom-0 right-1/4 h-[400px] w-[400px] translate-x-1/2 translate-y-1/2 rounded-full bg-violet-600/10 blur-3xl" />
        {/* Grille de points */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-screen-xl px-4 py-24 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[1fr_420px] lg:gap-16">

          {/* ── Colonne gauche : texte + actions ─────────────────────────── */}
          <div className="flex flex-col gap-8">

            {/* Badge */}
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1.5 text-xs font-semibold text-indigo-300">
                <svg viewBox="0 0 16 16" fill="currentColor" className="h-3.5 w-3.5" aria-hidden="true">
                  <path d="M7.25 3.688a8.035 8.035 0 0 0-4.872 4.872.75.75 0 0 1-1.428-.32 9.535 9.535 0 0 1 5.788-5.788.75.75 0 0 1 .512 1.236ZM13.5 1a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3ZM10.5 2a.5.5 0 0 0 0 1A5.5 5.5 0 0 1 16 8.5a.5.5 0 0 0 1 0A6.5 6.5 0 0 0 10.5 2ZM10 8.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0ZM8.5 10a.5.5 0 0 0 0 1A4.5 4.5 0 0 1 13 14.5a.5.5 0 0 0 1 0A5.5 5.5 0 0 0 8.5 10Z" />
                </svg>
                Assistant IA · Recherche vectorielle RAG
              </span>
            </div>

            {/* Titre */}
            <div>
              <h2
                id="ai-section-heading"
                className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl"
              >
                Pose-moi une question{' '}
                <span className="bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
                  directement
                </span>
              </h2>
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-gray-400">
                Mon assistant connaît l&apos;ensemble de mes projets, compétences et expériences.
                Il s&apos;appuie sur la recherche vectorielle pour retrouver les informations
                pertinentes avant de répondre — pas un simple chatbot générique.
              </p>
            </div>

            {/* Séparateur */}
            <div className="h-px w-16 bg-indigo-500/40" />

            {/* Questions suggérées */}
            <div className="flex flex-col gap-3">
              <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">
                Questions suggérées
              </p>

              {SUGGESTED_QUESTIONS.map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => openChat(question)}
                  className="group flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-left text-sm font-medium text-gray-300 transition-all hover:border-indigo-500/40 hover:bg-indigo-500/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 focus-visible:ring-offset-gray-900"
                >
                  {/* Icône bulle */}
                  <svg
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="h-4 w-4 shrink-0 text-indigo-400 transition-transform group-hover:scale-110"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 2c-2.236 0-4.43.18-6.57.524C1.993 2.755 1 4.014 1 5.426v5.148c0 1.413.993 2.67 2.43 2.902.848.137 1.705.248 2.57.331v3.443a.75.75 0 0 0 1.28.53l3.58-3.579a6.975 6.975 0 0 0 .157-.007 48.154 48.154 0 0 0 4.342-.408c1.438-.232 2.43-1.49 2.43-2.902V5.426c0-1.413-.992-2.67-2.43-2.902A49.777 49.777 0 0 0 10 2Z"
                      clipRule="evenodd"
                    />
                  </svg>

                  <span className="flex-1">{question}</span>

                  {/* Flèche → apparaît au hover */}
                  <svg
                    viewBox="0 0 16 16"
                    fill="currentColor"
                    className="h-4 w-4 shrink-0 text-indigo-400 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M2 8a.75.75 0 0 1 .75-.75h8.69L8.22 4.03a.75.75 0 0 1 1.06-1.06l4.5 4.5a.75.75 0 0 1 0 1.06l-4.5 4.5a.75.75 0 0 1-1.06-1.06l3.22-3.22H2.75A.75.75 0 0 1 2 8Z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
              ))}
            </div>

            {/* CTA principal */}
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => openChat()}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition-all hover:-translate-y-0.5 hover:bg-indigo-500 hover:shadow-indigo-500/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
              >
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
                  <path d="M3.505 2.365A41.369 41.369 0 0 1 9 2c1.863 0 3.697.124 5.495.365 1.247.167 2.18 1.108 2.435 2.268a4.45 4.45 0 0 0-.577-.069 43.141 43.141 0 0 0-4.706 0C9.229 4.696 7.5 6.727 7.5 8.998v2.24c0 1.413.67 2.735 1.76 3.562l-2.98 2.98A.75.75 0 0 1 5 17.25v-3.443c-.501-.048-1-.106-1.495-.172C2.033 13.438 1 12.162 1 10.72V5.28c0-1.441 1.033-2.717 2.505-2.914Z" />
                  <path d="M14 6c-.762 0-1.52.02-2.271.062C10.157 6.148 9 7.472 9 8.998v2.24c0 1.519 1.147 2.839 2.71 2.935.214.013.428.024.642.034.2.009.385.09.518.224l2.35 2.35a.75.75 0 0 0 1.28-.531v-2.07c1.453-.195 2.5-1.463 2.5-2.908V8.998c0-1.526-1.157-2.85-2.729-2.936A41.645 41.645 0 0 0 14 6Z" />
                </svg>
                Ouvrir l&apos;assistant
                <svg viewBox="0 0 16 16" fill="currentColor" className="h-4 w-4" aria-hidden="true">
                  <path fillRule="evenodd" d="M2 8a.75.75 0 0 1 .75-.75h8.69L8.22 4.03a.75.75 0 0 1 1.06-1.06l4.5 4.5a.75.75 0 0 1 0 1.06l-4.5 4.5a.75.75 0 0 1-1.06-1.06L11.47 8.75H2.75A.75.75 0 0 1 2 8Z" clipRule="evenodd" />
                </svg>
              </button>
              <p className="text-xs text-gray-500">
                Aucune inscription requise · Réponses en temps réel
              </p>
            </div>
          </div>

          {/* ── Colonne droite : preview (desktop uniquement) ─────────────── */}
          <div className="hidden lg:block">
            <StaticChatPreview />
          </div>

        </div>
      </div>
    </section>
  );
}
