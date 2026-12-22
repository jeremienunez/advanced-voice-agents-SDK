# TODO refondu - objectif package Node/npm

Objectif courant: publier `@voiceagentsdk/core` comme package Node/npm open-source alpha.

Position produit:

- Le SDK core fournit des primitives, des types, des ports et un runtime voice.
- Le starter VOIP RTC reste une demo locale et une reference d'integration.
- L'auth, les comptes utilisateurs, les tenants, le billing, la compliance, les secrets et le stockage production sont app-owned.
- Les integrations production branchent leurs propres adapters via les ports du SDK.

## Non-objectifs SDK core

Ne pas transformer le SDK en produit SaaS complet:

- pas de provider OAuth/JWT impose;
- pas de gestion utilisateurs;
- pas de base tenants imposee;
- pas de stockage production impose;
- pas de secret manager impose;
- pas de billing/compliance;
- pas d'ownership multi-tenant impose dans le runtime core.

## P0 - Bloquant avant publication npm alpha

### P0-001 - Finaliser les metadonnees npm

Statut: ferme pour alpha `0.1.0-alpha.1`.

Action:

- `"private": true` retire.
- `license`, `repository`, `bugs`, `homepage` et `publishConfig.access` ajoutes.
- `files` limite au package core attendu: `dist`, README, changelog, TODO, license.
- `test:package-metadata:bdd` verrouille ces invariants.

Validation:

- `pnpm build`
- `pnpm pack:dry-run`
- inspecter le tarball dry-run.

### P0-002 - Verrouiller les exports publics

Statut: ferme pour alpha.

Action:

- Garder les entrypoints publics stables:
  - `.`
  - `./sdk`
  - `./server`
  - `./server/browser`
  - `./server/providers`
  - `./server/media`
  - `./server/adapters/fastify`
  - `./client/browser`
- S'assurer que les types publics necessaires sont exportes.
- Eviter toute dependance starter dans le package core.

Validation:

- `pnpm test:public-boundaries:bdd`
- `pnpm typecheck:sdk`
- consumer fixture TypeScript minimal si besoin.

### P0-003 - Garder les invariants de securite deja fermes

Statut: ferme et couvert par `audit:solid`.

Ces points restent P0 car ils ne dependent pas d'une auth proprietaire:

- server-owned prompt policy reste suffix final apres learning;
- modele ne peut pas confirmer lui-meme une action tool;
- `ToolExecutionPolicyEngine` applique schema, timeout, quotas, confirmation, side effects, audit et redaction;
- starter production mode refuse les fallbacks dev silencieux.

Validation:

- `pnpm test:learning-preserves-server-policy:bdd`
- `pnpm test:model-cannot-self-confirm-tool:bdd`
- `pnpm test:pending-action-approval:bdd`
- `pnpm test:pending-action-expiry-quota:bdd`
- `pnpm test:tool-execution-policy-engine:bdd`
- `pnpm test:starter-production-mode:bdd`

### P0-004 - CI visible pour package alpha

Statut: ferme.

Action:

- Garder `.github/workflows/ci.yml`.
- Executer au minimum:
  - install;
  - build;
  - `audit:solid`;
  - `pack:dry-run`.

Validation:

- CI verte sur `main` et PR.

### P0-005 - README alpha clair

Statut: ferme pour alpha.

Action:

- Section installation npm ajoutee:
  - `pnpm add @voiceagentsdk/core`;
  - exemple minimal import SDK;
  - exemple minimal server/browser.
- Clarifier que la readiness production depend des adapters downstream.
- Garder la section "What this SDK intentionally does not own".
- Clarifier que le starter local/demo n'est pas une application multi-tenant production telle quelle.

Validation:

- README relu contre les claims reels.
- Aucun claim "starter production-ready out of the box".

## P1 - Publication alpha propre

### P1-000 - Adaptive Agent Learning Loop

Statut:

- Public SDK contracts: profiles, run records, repository, workflow, extractor, policy, status.
- Embedded implementation: in-memory run repository and local orchestrator.
- Starter integration: default `auto_apply_prompt_safe` demo profile.
- Distributed readiness: worker terminal status updates through shared run repository.
- UI proof: RTC learning timeline and Agent Bank version/audit visibility.

### P1-001 - Release workflow

Statut: ferme pour alpha.

Action:

- Strategie choisie: `0.1.0-alpha.x`.
- Procedure release ajoutee dans `RELEASE_ALPHA.md`.
- Optionnel: npm provenance / trusted publishing GitHub Actions.

### P1-002 - Exemples d'integration app-owned

Statut: ferme pour alpha docs.

Action:

- Ajouter des exemples docs ou `examples/`:
  - no-auth local;
  - `AuthTicketPort` avec JWT;
  - one-time WebSocket ticket;
  - custom enterprise session;
  - Fastify adapter minimal;
  - pending action approval flow;
  - custom secret resolver.

But:

- Montrer comment une app branche ses politiques sans que le SDK impose son auth.

### P1-003 - Documentation ports/adapters

Statut: ferme pour alpha docs.

Action:

- Documenter les ports publics principaux:
  - `AuthTicketPort`;
  - `TenantResolverPort`;
  - `SecretResolverPort`;
  - `PromptCompilerPort`;
  - `ProviderFactoryPort`;
  - `MemoryStorePort`;
  - `PendingActionPort`;
  - `ActiveAgentAssignmentPort`;
  - repository/store adapter contracts.

### P1-004 - Matrice Local / Starter / Production integration

Statut: ferme.

Action:

- Garder une matrice explicite:

| Capability | Local demo | Starter integration | Production app |
|---|---|---|---|
| Auth | dev/no-auth | custom `AuthTicketPort` | app-owned |
| Draft state | local file | repository port | durable DB |
| Active agent | global fallback | scoped port | explicit/scoped |
| Tool confirmation | pending action | pending action | app-owned approval UX |
| Learning | local async | Temporal optional | durable workflow |
| Memory | in-memory/local | Redis optional | app-owned Redis/DB |
| Graph | local/Postgres optional | optional graph | app-owned graph |
| Infra apply | plan/dev-local | opt-in | approval workflow |

### P1-005 - Starter production-mode usage guide

Statut: ferme pour alpha docs.

Action:

- Documenter les adapters obligatoires en `VOICE_STARTER_MODE=production`.
- Montrer une factory d'app downstream qui injecte:
  - auth verifier;
  - builder service;
  - learning service;
  - tenant resolver;
  - runtime memory store.

## P2 - Hardening apres alpha

### P2-001 - Agent explicite runtime et ownership

Statut: ferme (documentation).

- `APP_OWNED_INTEGRATION.md`, section "Agent Access": un ID d'agent envoye par
  un client doit etre autorise par le builder service de l'application.
- Le runtime core n'impose pas l'ownership; le starter exige deja un
  `builderService` app-owned en mode production.
- A rouvrir en P1 seulement si le starter devient une demo multi-tenant
  deployable (`getCompiledDraftForContext` ou `AgentAccessPolicyPort`).

### P2-002 - Validation JSON Schema plus complete

Statut: ferme.

- Objets et tableaux imbriques, `additionalProperties`, `patternProperties`,
  `enum`/`const`, bornes texte/tableau/nombre, `pattern`, `allOf`/`anyOf`/`oneOf`.
- `validateArguments` injectable dans `ToolExecutionPolicyEngine` pour le reste
  (`$ref`, `format`, `if`/`then`).

Validation: `pnpm test:tool-argument-schema:bdd`

### P2-003 - Pending actions durables

Statut: ferme.

- Adapter Redis du starter (`AGENT_PENDING_ACTION_DRIVER=redis`): decision
  unique entre serveurs, quota par session, expiration et retention cote Redis.
- In-memory garde pour local/demo, refuse en mode production.
- Non prevu pour Redis Cluster (scripts Lua sur plusieurs cles).

Validation:

- `pnpm test:pending-action-durability:bdd`
- `pnpm test:pending-action-decision-routes:bdd`

### P2-004 - Playwright smoke en CI

Statut: ferme.

- `pnpm audit:browser`, job CI `browser`: les cinq ecrans sans erreur console,
  session RTC simulee, approbation, refus, `learning.status applied`.

### P2-005 - Release quality polish

Statut: ferme, sauf l'API report.

- Badges README, `SECURITY.md`, `CONTRIBUTING.md`, changelog.
- [ ] API report ou typedoc si utile (le manifeste `audit:public-api` verrouille
      deja les exports).

### P2-006 - Boucle de confirmation, suites

- [ ] Transport cascade: au-dela de 120 s (`tool_result_timeout`), une
      approbation tardive s'execute mais n'atteint plus le modele.
- [ ] Une demande qui expire n'est annoncee au modele que si quelqu'un tente de
      decider ensuite.
- [ ] Transport Grok: file d'attente de `response.create` non portee, faute de
      cle pour verifier.

### P2-007 - Publication npm

- [ ] `@voiceagentsdk/core` n'est pas encore sur npm; suivre `RELEASE_ALPHA.md`.

## Tests gates recommandees

Avant chaque release alpha:

```bash
pnpm audit:solid
pnpm audit:browser
pnpm pack:dry-run
```

Avant publication npm:

```bash
pnpm build
pnpm test:public-boundaries:bdd
pnpm pack:dry-run
```

`audit:browser` couvre le smoke starter. Pour regarder a la main:

```bash
RTC_E2E_FAKE_PROVIDER=1 pnpm dev:voip-rtc
```

Puis verifier dans le navigateur:

- Command Center charge;
- Builder charge;
- Agents charge;
- RTC demarre en `E2E silence`;
- `session.started`, `session.ended`, `learning.status applied`;
- Environment charge;
- pas d'erreurs console.

## Front starter - rig facial FaceControls + affect LLM (2026-06-12)

Architecture validee: audio/transcript/affect -> calque FaceControls (20
controles ARKit/FACS 0..1) -> ressorts amortis analytiques -> deplacement
mask-gated du point cloud. Constantes sourcees (Bentivoglio 1997, etc.),
bornes BDD falsifiables. Plan detaille:
`~/.claude/plans/reflective-gathering-dusk.md`.

- [x] T1 core: transcripts role-aware (fix bug role "user" hardcode,
      gemini part.text = assistant). BDD role-propagation. Commit 5e15a59.
- [x] T2 core: protocole affect (VoiceAffect, union member, tool
      sideChannel:"affect" intercepte avant pending flow, onAffect,
      reducer client). BDD + test falsification securite (args modele
      ne peuvent pas declencher le side-channel). Intensite omise par
      le modele -> defaut documente 0.6 (constate en live Gemini, fixe).
- [x] T3 starter: FaceControls (20) + ressorts analytiques (stables
      dt<=50ms, presets par controle). BDD stabilite/convergence.
- [x] T4 starter: blink stochastique (taux par etat 19/27/24/14 par min,
      IBI gamma + refractaire 300ms, fermeture 40%/ouverture 60%) +
      idle (respiration 0.25Hz, derive regard, saccades). Remplace
      blinkAmount periodique. BDD bornes empiriques.
- [x] T5 starter: enveloppe audio (attack/silence, borne 48ms) +
      mapper affect (override LLM avec decroissance vers baseline
      mood, asymetrie L/R bornee). BDD.
- [x] T6 geometrie/shader: browMask + aAux3, uExpr/uBlink -> uCtrl[20],
      asymetrie sign(position.x), face-rig orchestrateur. BDD masques.
- [x] T7 integration: tool set_affect + suffix prompt serveur (porte par
      le prompt compiler, comme knowledge-policy), plumb snapshot.affect
      -> VoiceOrb (restamp horloge rAF), seeds par instance
      (2002/3003/4004/4005), reduced-motion neutre. Scripts bdd
      enregistres dans matrix + package.json core/starter.
- [ ] T8 verification: audit:solid OK (75/75, incl. fix learning heal +
      LOC), pack:dry-run OK, session live Gemini OK (event affect
      {smile} recu dans le journal SDK — critere falsifiable >=1 par
      echange emotionnel atteint; a re-tester avec le defaut 0.6).
      IMPORTANT avant retest live: hard-refresh la page (le move
      face-* -> face/ a casse le HMR de la page ouverte — rig fige).
      Reste: verif visuelle E2E fake provider (RTC_E2E_FAKE_PROVIDER=1
      — ports 8787/5177 occupes par le dev server longue duree; la
      sonde fake emet smile 0.8 a +2.5s), sweep reduced-motion,
      commits (user). Note: les passes audit:solid/e2e reassignent
      l'agent actif (solid seam) — recharger HUGO via Agents.

## Front starter - Palier 2 expressivite (2026-06-12)

Sources: ThreeLS/Llorach 2016 (bandes audio -> bouche), TalkingHead
met4citizen (moods/vivacite), Rhubarb ecarte (offline). Plan detaille:
`~/.claude/plans/reflective-gathering-dusk.md` section Palier 2.

- [x] E1 core: snapshot.outputBands — 4 bandes ThreeLS (0-500/500-700/
      700-3000/3000-6000 Hz) en distribution relative via Goertzel sur
      PCM16 (fenetres DFT 256), publiees avec outputLevel (48ms),
      invariantes au gain. BDD sines/bruit/silence/16kHz.
- [x] E2 starter: face/viseme.ts — formules ThreeLS adaptees
      (kiss->mouthFunnel, lipsClosed->mouthClose, mouthOpen->jawOpen);
      fallback enveloppe EXACT sans bands. Plumb HoloFrame.levelBands
      -> VoiceOrb outputBands -> RtcLab.
- [x] E3 starter: presets affect profonds (smile Duchenne, concern
      headPitch, surprise eyeWiden, thinking headYaw seede), emphase
      sur attack (raised-cosine 300ms, refractaire 800ms), gaze wander
      par mood (muted .9 >= idle .8 > engaged .5), bob parole borne
      0.08. face/liveliness.ts; poses mood absorbees dans moodBaseline.
- [ ] E4: gates passes (audit:solid + pack:dry-run), docs OK. Reste la
      verification visuelle live par Jeremie (hard-refresh d'abord) et
      la sonde fake provider quand les ports se liberent.

## Front starter - command deck 3D / three.js (2026-06-11)

- [x] Fondation: three 0.184.0 pin exact + postprocessing + @types/three
      (starter only), lockfile regenere pour le frozen-lockfile CI.
- [x] Scene engine: 2 canvases persistants (backdrop z-1, stage scisse
      z2), 1 rAF, vues trackees par rect (BDD scissor), theme tokens au
      runtime, prefers-reduced-motion qui stoppe les boucles (nouveau).
- [x] Portage hologramme three.js a parite pixel (gate screenshots),
      geometrie GPU partagee, holo-renderer.ts supprime, modules purs
      et BDD intouches.
- [x] Atmosphere deck persistante: dust field + volume wash (backdrop
      demi-resolution), pans eases entre modes (~700ms), intensite
      builder par etape, 2D boids morts supprimes.
- [x] RTC flagship: sol WebGL unifie au reflet, cone projecteur, post
      pmndrs une passe (bloom/aberration/grain/vignette), verifie live
      (arc listening/mute/idle complet, zero warning).
- [x] Hardening: reduced-motion sur VoiceOrb, fuite contextes WebGL
      sous churn corrigee (forceContextLoss au teardown), context-loss,
      fallback no-WebGL 5 modes, sweep 5 modes x 2 themes x 2 largeurs.
- [ ] Perf: ~25fps page-wide constate sur poste Linux/Mesa (ANGLE),
      borne presentation (2 swapchains alpha plein ecran) — re-mesurer
      sur d'autres GPU/OS; si confirme, envisager la fusion des deux
      canvases engine en un seul contexte (backdrop + stage scisse).
- [ ] Phase 2 (plus tard): migration WebGPU/TSL une fois le GLSL porte
      en TSL; OffscreenCanvas si jank main-thread.

## Front starter - refonte et hologramme (2026-06-10)

- [x] Refonte tokens: typo Bricolage Grotesque / Spline Sans / Spline Sans
      Mono, palette de-Googlisee, tokens RGB-triplet themes, purge des
      couleurs hardcodees, persistance du theme.
- [x] Hologramme: buste SDF procedural dans VoiceOrb (yeux/iris,
      clignement, machoire audio-reactive, moods par etat de session,
      fade projecteur). Test `test:voice-orb-geometry:bdd`.
- [x] Refonte home (Command Center): kickers mono, hero Bricolage avec
      accent, metric cards mono, hologramme partage en preview
      (`components/hologram/` + HologramBust), purge des derniers litteraux.
- [x] Refonte builder (immersion/psychologie): materialisation de l'agent
      (uniform uPresence — nuage disperse a l'etape 1, figure assemblee au
      compile), StepRail et inspector en langage mono, entree animee par
      etape (avec prefers-reduced-motion), preview list mono.
- [x] Refonte agents (Agent library): theatre hologramme dans le panneau
      detail (presence par statut — compile incarne, draft a moitie
      materialise), cartes/toolbar/carousel tokenises dark-safe, purge
      emojis et CSS mort, fix boucle infinie carousel (index derive de la
      selection). Test `test:agent-bank-view-model:bdd`.
- [x] Passe dimensionnement contemplatif: rythme de page 28, display 30px
      partout, theatres hologramme agrandis (home 240 / builder 230 /
      agents 280), paddings premium 28-32. Verifie light+dark, 1540+1280.
- [x] Refonte RTC lab (3d/magie): console de config remontee au-dessus de
      la scene, scene hero pleine largeur avec HUDs de verre inclines en
      3D, sol holographique en grille perspective, reflet WebGL du buste
      au sol, regard qui suit le pointeur (gazeTarget pur + BDD). Fix
      racine fade-in/forwards qui piegait les overlays fixed (drawer
      visible sous la page). Split holo-motion.ts (LOC 300).
- [x] Refonte hologramme style scan structure (reference user): lattice
      spherique/cylindrique hybride raymarche sur le SDF (anneaux
      ordonnes type scan 3D), tete flottante, relief peint (orbites
      sombres compactes, arete du nez/arcades en lumiere), lumiere
      alignee camera, perspective rapprochee, points uniformes brillants.
      Outil dev scripts/dev-face-preview.ts (rendu PNG offline pour
      iterer). BDD mis a jour sur la nouvelle spec (7 scenarios).
- [x] Micro-expressions par etat (lattice morphing): moodExpression pur
      dans holo-motion (idle neutre / listening tilt attentif + yeux
      ouverts / speaking sourire / muted tete baissee + coins tombes),
      uniform uExpr ease dans le renderer (jamais de snap). BDD
      mood-expressions-distinct-and-bounded.
- [x] Hologramme verifie en session live (Gemini reel, mode E2E silence):
      listening 33s (tilt + teinte verte), mute 78s (bow + retrait +
      liseré rouge), stop propre vers idle.
- [x] Visage photo-fidele (2026-06-11): pipeline face-scan (MediaPipe
      landmarks + luminance photo dans Chrome → asset quantise commite),
      builder par calques (scan 16.8k pts + lattice 120 anneaux), hull
      silhouette cheveux trace depuis la photo de face, beardMask,
      aScale anti-blowout. BDD 9/9, tsc clean, verifie in-app.
- [x] Hull profil (2026-06-11): hullSide trace main depuis profil droit,
      intersection deux vues dans skullDistance, scan pre-clampe dans le
      hull au packing (front MediaPipe degonfle 0.64→0.50, occiput
      photo-exact -0.87, nuque effilee).
- [x] Crane photo-driven (2026-06-11): segmentation MediaPipe
      ImageSegmenter pixel-pres sur les 3 vues, calque crane bake
      (anneaux elliptiques silhouette-frontale × profil, luminance
      triplanaire face/profil/arriere, 10.9k pts), lattice SDF reduit a
      la base du cou. Plus aucun polygone trace a la main.
- [x] Buste photo-driven (2026-06-11): cou + epaules calcules des images
      (superellipse = vrai hull deux vues, arc constant, occlusion
      menton = ombre honnete), miroir/sol descendus sous le buste,
      camera des props resynchronisee. Zero heuristique main.
- [ ] Articulations de la bouche pilotees par la video de reference
      (l'utilisateur fournit la video — mapper visemes/keyframes sur le
      calque scan via les masques bouche existants).
- [x] Refonte environment (OnboardingConfig): hero tokenise 30px (glass
      blanc purge), metrics/pills/kickers/steps en mono, focus ring
      tokenise, terminal infra en font-mono sur dark fixe, entree animee
      des etapes (stepArrive), classes onboarding* mortes purgees,
      poids 850 calmes. Verifie light + dark.
