# Changelog

## fix: agents et appel a jour apres navigation dans le studio

Status: implemented
Date: 2026-12-22

### Intent

Depuis que le studio garde l'appel et la liste des agents d'un ecran a l'autre,
tous deux pouvaient montrer un etat ancien.

### Changement de comportement

- La liste des agents se recharge en ouvrant l'ecran Agents ou la palette: un
  brouillon enregistre par le builder y apparait.
- Choisir un autre agent vide l'ecran d'appel: la conversation et le bilan
  d'un agent ne s'affichent plus sous le nom d'un autre.

### Journal

- Starter: `App.tsx`, `hooks/useRtcLab.ts`.
- Tests: le parcours navigateur appelle un second agent apres un premier appel.

## feat: formulaires du studio en mouvement

Status: implemented
Date: 2026-12-22

### Intent

Un mouvement dans un formulaire doit dire quelque chose: d'ou l'on vient, ce
qui manque, ce qui vient de s'ouvrir. Rien ne bouge pour decorer.

### Changement de comportement

- Un seul anneau de focus par formulaire: il glisse d'un champ a l'autre, et
  nait au point touche au premier clic.
- Une erreur apparait quand on quitte le champ ou a l'envoi, jamais pendant la
  frappe, et disparait des que c'est corrige.
- Le bouton d'envoi n'est plus grise quand le formulaire est incomplet: il
  mene au premier champ a remplir.
- Le choix segmente et les sections repliables s'ouvrent sans fondu ni saut.
- `prefers-reduced-motion` garde les etats et retire les trajets.

### Journal

- Starter: `components/ui/MotionForm.tsx`, `field-ring.ts`, `use-field-error.ts`,
  `field-validity.ts`, `FieldMessage.tsx`, `styles/form-motion.css`.
- Tests: le parcours navigateur envoie un formulaire incomplet et verifie que
  le focus et les messages montrent ce qui manque.

## feat: habillage "Cinema" et pistes d'activite pour le studio

Status: implemented
Date: 2026-12-22

### Intent

Laisser l'agent seul dans son cadre et montrer ce qu'il utilise sans rien
accrocher autour de lui. La reference est la table de montage: une piste par
connexion, le present au bord droit.

### Changement de comportement

- Ecran d'appel: cinq pistes sous l'hologramme (appelant, voix, documents,
  outils, memoire). Chaque activite laisse un bloc, et une attente de decision
  est hachuree. Les pistes du dernier appel restent visibles jusqu'au suivant.
- Conversation: une recherche documentaire prend la couleur des documents.
- Builder et Agents: les connexions sont une liste. Une ligne se remplit quand
  l'etape est reglee et ouvre cette etape.
- Agents: la ligne choisie prend la couleur de son panneau et le rejoint.

### Journal

- Starter: `components/connections/`; historique pur et teste dans
  `domain/runtime/track-history.ts`; etats dans
  `domain/runtime/call-connections.ts` et `domain/builder/step-connections.ts`.
- Starter: tokens `--panel*`, `--track-*` et `--display-*`: un habillage se
  change dans `styles/tokens.css` seul. Polices Gloock et Figtree.
- Tests: `test:connections:bdd`.

## feat: studio du starter repense autour de quatre ecrans

Status: implemented
Date: 2026-12-22

### Intent

L'interface du starter melangeait francais et anglais, repetait les memes
informations sur plusieurs ecrans et n'etait pas utilisable sur telephone.

### Changement de comportement

- Quatre ecrans: Agents, Builder, Call, Setup. Le Command Center, le Hub et le
  carousel 3D disparaissent; `?mode=command` ouvre Agents.
- Interface en anglais partout, themes clair et sombre, telephone et tablette.
- Le Hologramme occupe l'ecran d'appel. Son contraste est retabli: les couleurs
  du shader etaient encodees deux fois en sRGB.
- La conversation reunit ce qui est dit et les outils utilises, et reste lisible
  apres l'appel avec le resultat d'apprentissage.

### Journal

- Starter: vues Simple et Complete, palette de commandes, approbation des
  actions sur l'ecran d'appel.
- Starter: `pnpm demo`, studio complet sans serveur ni cle.
- Tests: navigation, modele de l'ecran d'appel et de la page Setup; le parcours
  navigateur suit les nouveaux ecrans.

## fix: approuver exactement ce qui sera execute

Status: implemented
Date: 2026-12-22

### Journal

- Quand `validateArguments` complete ou reecrit les arguments d'un outil, la
  demande d'approbation montre maintenant les arguments enregistres, ceux qui
  seront executes, et non plus ceux envoyes par le modele. Le resultat
  `confirmation_required` les porte dans `arguments`.
- `multipleOf` compare des decimaux exacts: `1000000000.5` n'est plus accepte
  comme multiple de 1, et `1234567.89` reste un multiple de 0.01.

### Validation

- `test:tool-confirmation-loop:bdd` et `test:tool-argument-schema:bdd`: les
  nouveaux cas echouent sur le code precedent.
- `pnpm audit:solid`, `pnpm audit:browser`, `pnpm pack:dry-run` OK

## feat: boucles de session et de confirmation completes

Status: implemented
Date: 2026-12-22

### Intent

Finir ce que le SDK annoncait sans le livrer de bout en bout: une action
sensible pouvait etre mise en attente mais jamais approuvee depuis l'interface,
et raccrocher faisait perdre le transcript et le resultat d'apprentissage.

### Changement de comportement

- Client navigateur: apres `disconnect()`, le snapshot reste en `ended` avec le
  transcript et les appels d'outils, au lieu de revenir a `idle` vide. Audio et
  micro sont liberes immediatement; le socket attend le resume et le statut
  d'apprentissage final, puis se ferme.
- Starter en `VOICE_STARTER_MODE=production`: les pending actions en memoire
  sont refusees. Utiliser `AGENT_PENDING_ACTION_DRIVER=redis` ou injecter un
  `PendingActionPort`.
- Arguments d'outils: le schema est applique en profondeur. Des arguments
  jusqu'ici acceptes a tort peuvent etre refuses.

### Journal

- Core: `resolveToolConfirmation` (session et `BrowserVoiceService`) transmet
  approbation, refus, echec ou expiration au modele et au navigateur;
  `ToolCallEntry.confirmation` porte la demande cote client.
- Core: `validateArguments` injectable dans `ToolExecutionPolicyEngine`.
- Core: raccrocher pendant un appel d'outil ne fait plus tomber le processus;
  une session ne se termine et n'apprend qu'une fois; la connexion fournisseur
  est refermee si le navigateur part pendant le demarrage.
- Core: OpenAI, `response.create` attend la fin de la reponse en cours quand un
  resultat d'outil arrive.
- Starter: `PendingActionPort` Redis; routes approve/reject en 404/409/502
  lisibles avec CORS; `draftId is required` repond 400 et non plus 200.
- Starter: carte d'approbation dans le RTC Lab (arguments, raison, compte a
  rebours, erreurs) et liste des appels d'outils dans Diagnostics.
- Tests: smoke navigateur sur le bundle de production (`audit:browser`, job CI
  `browser`); `test:rtc-e2e` autonome; build du front et six tests oublies
  ajoutes a `audit:solid`; un test hors matrice fait echouer la gate.
- Scripts: chemins `.env` et `.builder-state` de `test:db` corriges.

### Validation

- `pnpm audit:solid`, `pnpm audit:browser`, `pnpm pack:dry-run` OK
- `test:db` et `test:knowledge-tool` non executes: base Postgres et cle Voyage
  requises.
- Aucune session avec un vrai modele: pas de cle fournisseur disponible.

## feat(face): Palier 2 expressivite — visemes audio + vivacite TalkingHead

Status: implemented locally
Date: 2026-06-12

### Intent

"Je veux vraiment que le visage soit super expressif": la bouche doit
suivre la FORME du son (pas juste le volume), et le visage doit porter
les comportements d'engagement des references etudiees (ThreeLS,
TalkingHead met4citizen; Rhubarb ecarte — offline).

### Journal

- Core — `snapshot.outputBands`: distribution spectrale relative sur les
  4 bandes ThreeLS (0-500/500-700/700-3000/3000-6000 Hz, Llorach 2016),
  Goertzel sur grille DFT (fenetres 256, 3 max par chunk PCM16 24kHz),
  publiee avec outputLevel (cadence 48ms), invariante au gain, remise a
  zero aux memes points que le level. BDD sines/bruit/silence/16kHz.
- Starter — `face/viseme.ts`: formules ThreeLS adaptees du dB absolu a
  la distribution relative — voyelles ouvertes -> jawOpen (graves moins
  sibilantes), "oo" -> mouthFunnel (creux 700-3000 gate par la formante
  500-700), sibilantes -> mouthClose; gate enveloppe partout; fallback
  EXACT sur le chemin enveloppe sans bands (HologramBust, still).
- Starter — `face/liveliness.ts`: emphase sur attaque (flash sourcils +
  micro-nod, raised-cosine 300ms, refractaire 800ms), gaze wander par
  mood (complement du eye-contact TalkingHead 0.2 idle / 0.5 speaking:
  muted 0.9 >= idle 0.8 > engaged 0.5), head-bob de parole borne 0.08
  gate par l'enveloppe (speaking uniquement).
- Starter — presets affect approfondis: smile Duchenne (+eyeSquint),
  concern baisse la tete (headPitch -0.25i), surprise ecarquille
  (+eyeWiden 0.55i), thinking averte le regard (headYaw seede ±0.18i).
  Poses mood absorbees dans moodBaseline (poseForMood supprime du rig);
  canaux tete clampes signes [-1,1].
- Plumb: HoloFrame/FaceRigFrame.levelBands, VoiceOrb outputBands prop,
  RtcLab passe snapshot.outputBands. Reduced-motion: still ignore
  emphase/bob (BDD), bands absents -> fallback enveloppe.
- BDD nouveaux: test:audio-band-levels:bdd (core), test:face-viseme:bdd,
  test:face-liveliness:bdd (starter) — enregistres dans la matrix.

### Validation

- audit:solid + pack:dry-run; verification visuelle live par Jeremie
  (hard-refresh d'abord — voir note HMR plus bas).

## feat(voice): rig facial FaceControls + side-channel affect LLM

Status: implemented locally
Date: 2026-06-12

### Intent

Rendre le visage hologramme vivant et semantiquement expressif:
audio/transcript/affect -> calque FaceControls (20 controles ARKit/FACS
0..1) -> ressorts amortis analytiques -> deplacement mask-gated du point
cloud. Le LLM signale ses changements de ton via un tool side-channel
`set_affect` intercepte par le serveur (jamais execute comme action).

### Journal

- Core — transcripts role-aware (commit 5e15a59): `onTranscript` gagne
  `role?` sur le port + 4 transports; gemini `part.text` etiquete
  assistant; bridge fallback "user". BDD role-propagation.
- Core — protocole affect: `VoiceAffect{label,intensity}` (labels
  fermes: neutral/smile/concern/surprise/thinking), union member
  `{type:"affect"}`, `VoiceSessionTool.sideChannel:"affect"`,
  interception dans `handleFunctionCall` AVANT le pending flow
  (`affect-side-channel.ts`), `onAffect` -> bridge -> reducer snapshot
  client. Intensite omise par le modele -> defaut documente 0.6
  (constate en session live Gemini: appel avec label seul donnait un
  smile invisible a 0). Test falsification securite: des ARGUMENTS
  modele contenant "sideChannel" ne declenchent pas le canal — le
  cycle policy complet s'applique.
- Starter — rig pur: `face/controls.ts` (20 controles, presets
  omega/zeta par groupe), `face/springs.ts` (pas analytique ferme,
  inconditionnellement stable dt<=50ms), `face/audio.ts` (enveloppe
  attack/silence, resolution 48ms documentee), `face/affect.ts`
  (override LLM avec decroissance tau~6s vers baseline mood, asymetrie
  L/R seedee bornee), `holo-micromotion.ts` (blink stochastique par
  etat 19/27/24/14 par min, IBI gamma + refractaire 300ms, fermeture
  40%/ouverture 60%; respiration 0.25Hz, derive regard, saccades —
  bornes Bentivoglio 1997 falsifiables en BDD), `face/rig.ts`
  (orchestrateur stateful, remplace la moitie expression de HoloFigure).
- Starter — geometrie/shader: `browMask` + attribut `aAux3`,
  `uExpr`/`uBlink` remplaces par `uCtrl[20]`, asymetrie
  `sign(position.x)`, breath remplace le scale bake sinusoidal.
- Starter — integration: tool `set_affect` toujours expose par le
  toolset; contrat d'expression appende par le prompt compiler
  (`affect-policy.ts`, meme pattern que knowledge-policy — suffix
  server-owned apres learning); `snapshot.affect` -> RtcLab -> VoiceOrb
  (restamp wall-clock -> horloge rAF); seeds distincts par instance;
  reduced-motion: pose statique neutre, yeux ouverts.
- E2E fake provider: `emitFunctionCall` + sonde affect deterministe
  (smile 0.8 a +2.5s) pour verifier le sourire sans vrai modele.
- BDD nouveaux: voice-affect-side-channel (core), face-rig,
  holo-micromotion (starter); attentes prompt-compiler/provider-factory
  mises a jour (set_affect toujours dans le toolset).
- fix(learning) decouvert par le gate e2e: un draft compile avant
  l'existence de la server policy (etat local herite, ex. agent HUGO)
  faisait echouer le learning a CHAQUE session ("Compiled prompt is
  missing server policy" — visible en live comme "Learning loop
  failed"). `validateAndApply` impose desormais la policy
  (`appendServerOwnedPromptPolicy`, idempotent: strip + re-append en
  suffix final) au lieu de seulement la verifier; l'assert reste en
  garde finale. BDD: learning-heals-legacy-draft-compiled-without-policy.

### Validation

- `pnpm audit:solid` OK / `pnpm pack:dry-run` OK.
- Session live Gemini (agent reel): event `{type:"affect",
  label:"smile"}` recu dans le journal SDK du client — le critere
  falsifiable ">=1 event affect par echange emotionnel" est atteint;
  l'intensite omise par Gemini a motive le defaut 0.6.
- Reste a verifier visuellement: sonde fake provider (ports occupes par
  le dev server longue duree), sweep reduced-motion complet.

## feat: command deck 3d — portage three.js + atmosphere persistante

Status: implemented locally
Date: 2026-06-11

### Intent

Porter le rendu hologramme main-WebGL vers three.js derriere un scene
engine unifie, puis donner aux cinq modes studio une atmosphere de pont
de commandement persistante, avec une scene RTC flagship post-processee.

### Journal

- Dependances starter-only: three@0.184.0 (pin exact), postprocessing
  (pmndrs), @types/three. Lockfile regenere (CI frozen-lockfile).
- `components/scene/`: SceneEngine (2 canvases persistants — backdrop
  z-1 + stage scisse z2 dans StudioShell, 1 rAF, DPR<=2, context-loss),
  view-registry (mapping rect->scissor BDD-teste), scene-theme (tokens
  --studio-*-rgb lus au runtime, observer .studio-dark), mode-director
  (signatures deck par mode, pans eases ~700ms), scene-motion-policy
  (prefers-reduced-motion stoppe reellement les boucles — nouveau),
  atmosphere-field/volume + deck-backdrop (poussiere parallaxe pointer,
  glow ancre par mode, shafts, restraint light-theme). Le backdrop rend
  en demi-resolution upscalee CSS (cout fragment /4, invisible a l'oeil).
- Portage hologramme a parite pixel: holo-shaders (GLSL verbatim), holo-
  points (BufferGeometry partagee 1 upload GPU, CustomBlending ONE/ONE
  premultiplie, depth off), holo-figure (easing uExpr + LCG glitch par
  instance). holo-renderer.ts supprime. Modules purs et BDD voice-orb
  intouches.
- HologramBust devient une vue de stage partagee (contrat de props
  inchange); VoiceOrb garde un renderer dedie (3 contextes max).
- RTC flagship: sol grille WebGL (remplace .rtcStageFloor CSS) + reflet
  dans le meme espace pseudo-camera, cone projecteur volumetrique, trio
  mirror/echo/main en une scene pour la RenderPass, post pmndrs en une
  passe (bloom seuil .45 / intensite .5 / demi-resolution, aberration
  chromatique, grain, vignette — tune live contre le blowout du visage).
  Verifie en session live (E2E silence): listening 35s, mute 62s,
  unmute, stop -> idle propre, zero warning console.
- Hardening: VoiceOrb respecte prefers-reduced-motion (une pose statique
  par changement d'etat, reprise live au flip); fuite de contextes WebGL
  sous churn de modes corrigee (canvas par mount + forceContextLoss au
  teardown — Chrome evincait les contextes apres ~16 visites RTC);
  glowPulse nav/health stoppe sous reduced motion (page pixel-statique);
  context-loss recovery et fallback no-WebGL verifies sur les 5 modes.
- 2D boids components/atmosphere/ (palette Google, jamais monte)
  supprime; ancres par mode reprises dans mode-director.
- BDD: test:scene-deck:bdd (scissor mapping, deck targets/easing, motion
  policy, parsing triplets RGB) integre a audit:solid.

### Validation

- `pnpm audit:solid` OK / `pnpm pack:dry-run` OK
- Sweep navigateur 5 modes x light/dark x 1540/1280: zero erreur
  console, zero scrollbar horizontale, overlays (drawer diagnostics,
  loaders builder, carousel agents) au-dessus du stage canvas.
- Session RTC live OK; reduced-motion, context-loss, no-WebGL, churn
  20 cycles sans fuite OK.
- Note perf: ~25fps page-wide sur ce poste Linux/Mesa (ANGLE) — borne
  par la presentation de deux swapchains alpha plein ecran, invariant
  au cout fragment; scripting sous budget (zero long task). A re-mesurer
  sur d'autres GPU/OS avant d'optimiser davantage.

## feat(rtc): visage photo-fidele pour l'hologramme — pipeline face-scan

Status: implemented locally
Date: 2026-06-11

### Intent

Reproduire fidelement le visage de reference (photos face/profils/arriere)
dans l'hologramme du voice orb, en remplacant le sculpt SDF approximatif
par un pipeline d'extraction photo + design par calques.

### Methode

La methode complete (commandes, calculs de recalage, hull deux vues,
luminance triplanaire, verification) est documentee dans
`starters/voip-rtc/scripts/face-scan/README.md` — l'asset est
regenerable depuis les photos de reference en deux commandes.

### Journal

- `scripts/face-scan/` (nouveau): pipeline one-shot d'extraction —
  `extract.html` (MediaPipe FaceLandmarker dans Chrome: 478 landmarks 3D,
  densification hex-grid + profondeur IDW, luminance photo par point),
  `serve.ts` (serveur statique), `pack-face-scan.ts` (recalage dans le
  repere facial du shader — yeux ±0.2/0.12, bouche 0/-0.345 —, lissage de
  profondeur par voisinage, couture sur le SDF crane, hull silhouette
  trace a la main depuis la photo de face, quantization Int16/Uint8).
- `src/components/hologram/face/scan.ts` (genere, commite): asset ~16.8k
  points du visage du sujet, luminance photo bakee en canal shade.
- `face/geometry.ts`: builder par calques — calque SCAN (la ressemblance)
  + calque LATTICE (crane/cheveux/oreilles/cou, fenetre visage exclue,
  cap de resolution leve 56→120 anneaux, ~28.5k points total, tri
  couronne→cou); `skullCoreDistance` (cheveux genereux volontairement) +
  `skullDistance` = core ∩ hull photo (silhouette cheveux exacte);
  `beardMask` (barbe taillee + moustache), hairline du sujet (tempes
  degagees, nuque effilee), meches sombres balayees vers le haut.
- `holo-shaders.ts` / `holo-points.ts`: attribut `aScale` — le calque
  scan rend des points plus fins (x0.58) et freine l'accumulation
  additive (x0.27) pour eviter le blowout sous bloom.
- BDD `test-voice-orb-geometry-bdd.ts`: scenarios re-ecrits pour le
  design par calques (points sur SDF *ou* fenetre scan, ancrage du scan
  sur le repere facial, masque barbe) — 9/9 verts; tsc clean.
- Verification visuelle: previews 0/±90/180° vs crops de reference +
  passe navigateur in-app (glow maitrise, visage reconnaissable).

### Addendum (meme jour)

- Hull profil ajoute (`hullSide`, trace a la main depuis profil droit,
  meme methode grille): intersection visual-hull a deux vues dans
  `skullDistance` — occiput photo-exact (z -0.87), nuque effilee,
  surplomb de la houppette. Les points scan sont pre-clampes dans le
  hull au packing (4471 points recales — corrige le front bombe du z
  MediaPipe, 0.64 → 0.50 conforme au profil photo). Core SDF rendu
  uniformement genereux (occiput ry 0.55/rz 0.6, quiff rz 0.32) pour
  que le hull taille tout. BDD 9/9, tsc clean, verifie in-app.

### Addendum 2 — crane photo-driven (meme jour)

- Fini les polygones traces a la main: MediaPipe ImageSegmenter (selfie
  model) segmente personne/fond au pixel sur les 3 vues (face, profil
  droit, arriere) dans extract.html; silhouettes denses = bornes du
  masque par ligne (300+ lignes/vue), verifiees visuellement superposees
  aux photos.
- Le crane/cheveux est un calque bake dans l'asset (10.9k points):
  sections elliptiques par ligne tendues entre silhouette frontale
  (etendue x) et profil (etendue z), luminance photo triplanaire
  (face/profil/arriere ponderee par l'orientation) par point, plancher
  0.13 pour la lisibilite hologramme. Le lattice SDF ne garde que la
  base du cou (sous -0.85, fondu projecteur), blend cylindre stable
  sous -0.6 (les silhouettes oscillent au cou).
- Clamp du visage contre le profil segmente (2176 points, front
  MediaPipe degonfle), couture du bord d'ovale sur l'ellipse de
  section. BDD layered-surfaces reecrit (appartenance: SDF cou, hulls
  photo, fenetre visage). 9/9 verts, tsc clean, verifie in-app.

### Addendum 2bis — lecture du crane de face (meme jour)

- Camera du shader reculee z 2.15 → 3.1 a focale equivalente: la camera
  proche grossissait le plan visage ~1.4x contre les cotes du crane
  (effet "Hey Arnold" de face). Anneaux de calotte decimes
  proportionnellement au rayon (hotspot additif au sommet), points
  cheveux plus petits/sombres, peinture de relief du lattice calmee.

### Addendum 3 — cou et epaules photo-driven (meme jour)

- Meme methode etendue au buste: les anneaux descendent jusqu'a -1.25
  (epaules/pull), largeurs depuis la silhouette frontale, profondeurs
  depuis le profil, luminance triplanaire du pull comprise. Zero
  heuristique a la main: le blend cylindre de cou et les caps d'epaules
  sont supprimes — sections en superellipse (exposant 2 tete → 3.7
  torse, le vrai hull a deux vues) echantillonnees a arc constant, pas
  de y adaptatif dans les pentes (epaules = coque, pas pile d'assiettes).
- Bande sous-menton laissee en ombre honnete: dans le profil photo le
  menton occulte la gorge — le hull n'a aucune donnee reelle la.
- Plan miroir et sol descendus sous le buste (-1.28); camera GLSL des
  props resynchronisee sur celle du hologramme (z 3.1 — elle etait
  restee a 2.15 apres le recul anti-fisheye). Fade projecteur -1.0→-1.3.
- BDD 9/9, tsc clean, verifie in-app.

### Next

- Articulations de la bouche pilotees par video de reference (a venir).

## feat: refonte du front starter + hologramme voice orb

Status: implemented locally
Date: 2026-06-10

### Intent

Refonte visuelle du studio (starter voip-rtc) au niveau tokens, sans
toucher a l'architecture feature-slices, puis remplacement du rendu de
VoiceOrb par un buste hologramme procedural.

### Journal

- `src/styles/design-system.css`: typo Bricolage Grotesque (display) +
  Spline Sans (body) + Spline Sans Mono (token `--font-mono` ajoute);
  palette de-Googlisee (action #155fd4 light / #4cc3ff dark, surfaces navy
  profond en dark); nouveaux tokens RGB-triplet (`--studio-*-rgb`) pour les
  rgba() composes — appliques aux 3 blocs (light, media query, .studio-dark).
- Purge des couleurs Google hardcodees dans VoiceOrb, SelectSpace,
  BuilderLab, StepRail, RtcLab(+effects), RtcPanels, CommandCenter.preview,
  loader, rtc.css, ui-components — remplacees par tokens ou nouvelle palette.
- `StudioShell.tsx`: persistance du theme (`studio_theme` en localStorage,
  meme pattern que `studio_mode`).
- `features/rtc/components/voice-orb/`: `face/geometry.ts` (buste SDF —
  crane, arcades, joues, nez arete/pointe/ailes, levres sup/inf, machoire,
  menton, oreilles, cou, epaules; globes oculaires avec iris; shading
  lambert precompute; fade projecteur a la base; deterministe par seed) et
  `holo-renderer.ts` (WebGL points additifs, clignement periodique,
  machoire pilotee par le niveau audio, moods idle/listening/speaking/muted,
  scan, glitch, echo). `VoiceOrb.tsx` modifie en place — contrat de props
  inchange, fallback visible si WebGL indisponible.
- BDD: `test:voice-orb-geometry:bdd` (starter + racine) — seed-stable,
  points sur la surface SDF, masques anatomiques coherents, yeux/fade.
- `audit:architecture`: cible `examples` retiree (dossier supprime).
  Etat: depcruise OK (714 modules), typecheck starter OK.
- Refonte home (Command Center): hologramme promu en primitive partagee
  `components/hologram/` (face-geometry, holo-renderer, shared-geometry,
  HologramBust) — utilise par VoiceOrb (rtc) et la voice preview du home
  (mini-stage sombre). Hero en font-display avec accent, kickers et data
  en `--font-mono`, metric cards, hover des cartes apaise, derniers
  litteraux (#3b82f6, rgba 37/99/235) convertis en tokens. Verifie light
  + dark; depcruise OK (717 modules); test geometrie relocalise et vert.
- Refonte builder (immersion): uniform `uPresence` dans le holo-renderer —
  sous 1.0 le nuage se disperse et converge a mesure que l'agent prend
  forme; le Live preview du builder materialise l'agent etape par etape
  (presence = etapes debloquees / 6, easing doux). StepRail en mono
  lowercase (rail tokenise), inspector en liste discrete, eyebrow global
  en mono, entree animee du contenu d'etape (desactivee en
  prefers-reduced-motion). Verifie light + dark; typecheck + depcruise OK.
- Refonte agents (Agent library): theatre hologramme en tete du panneau
  detail — la presence reflete le statut (compile/ready incarne a 1.0,
  compile casse 0.78, draft 0.45 a moitie materialise, etat vide 0.08 en
  poussiere). Cartes, toolbar, badges, toggle layout et carousel coverflow
  retokenises dark-safe (purge des blancs/bleus hardcodes et des emojis,
  CSS mort retire); stats de la bank en metric cards mono. Fix d'une
  boucle infinie React preexistante (deux useEffect en sync
  bidirectionnelle activeIndex/selection qui oscillaient au changement de
  filtre) — l'index du carousel derive desormais de la selection, source
  de verite unique. BDD: `test:agent-bank-view-model:bdd` (filtres,
  selection par defaut, labels readiness). Verifie light + dark
  (carousel + grid); typecheck + depcruise OK (718 modules).
- Refonte RTC lab (3d/magie): la console de config (ws/provider/model/
  voice/input + actions) remonte au-dessus de la scene en barre mono — le
  dock du bas disparait; la scene devient le hero pleine largeur (64vh)
  avec HUDs de verre sombres (Session+Learning a gauche, Live transcript
  a droite) inclines en perspective vers la figure et qui s'aplanissent
  au survol; sol holographique en grille perspective animee (coupee en
  prefers-reduced-motion). WebGL: reflet du buste sur le sol (uniform
  uMirror, passe miroir fade exp) et regard qui suit le pointeur (uniform
  uGaze — yaw/pitch du buste + les yeux qui menent, easing attention
  0.045); fonctions pures extraites dans components/hologram/
  holo-motion.ts (gazeTarget, blinkAmount) pour rester sous les 300 LOC.
  BDD etendu: gaze-is-centered-and-clamped, blink-is-periodic-and-bounded
  (6 scenarios verts). Fix racine: fadeIn en fill forwards retenait un
  transform identity et faisait de chaque section .fade-in un containing
  block — le drawer diagnostics (position fixed) apparaissait dans le
  flux sous la page; le fill est retire (etat final = etat naturel),
  drawer verifie ouvert/ferme. Halo rectangulaire du wrapper voice-orb
  retire (le spotlight de scene porte la lumiere). Verifie light + dark;
  typecheck OK, depcruise OK (720 modules), LOC OK.
- Micro-expressions + verification live + refonte environment (fin de la
  passe hologramme): `moodExpression` pur dans holo-motion (listening =
  tilt attentif + paupieres ouvertes, speaking = sourire des coins,
  muted = tete baissee + coins tombes, idle neutre) — cible easee dans
  le renderer (uniform uExpr vec4, 0.04/frame, les changements d'etat
  morphent sans snap); deformations dans le vertex shader via les
  canaux jaw/eye existants + pitch/roll du buste. Verifie en session
  RTC LIVE (Gemini, entree E2E silence): listening reel 33s (tilt,
  teinte verte), mute 78s (bow, figure en retrait), retour idle au stop.
  Refonte environment: hero tokenise (30px display, glass blanc light-
  only purge), summary metrics / pills statut / kickers d'etape /
  numeros du rail en mono, focus ring sur token, terminal infra en
  --font-mono sur dark fixe, entree stepArrive des panneaux d'etape
  (reduced-motion ok), classes onboarding{Page,Hero,Status,Summary,
  Grid} mortes purgees, poids 850 ramenes a 600. BDD: 8 scenarios orb
  verts (+mood-expressions-distinct-and-bounded), bank vert; typecheck
  OK; depcruise OK (722 modules); verifie light + dark.
- Refonte hologramme "scan structure" (reference fournie par l'user — le
  stipple aleatoire faisait peur): le nuage devient un lattice ordonne
  type scan 3D — calotte spherique sur le crane + anneaux horizontaux
  reguliers raymarches sur le SDF (les rayons frappent le plan du visage
  perpendiculairement, espacement constant sur les traits). Tete
  flottante (epaules retirees), orbites profondes et levres dans le SDF,
  relief peint dans le canal shade (puits sombres compacts aux orbites/
  ligne de bouche, arete et pointe du nez, arcades, joues et menton en
  lumiere), lumiere alignee camera (le front lit uniforme, les flancs
  tombent par courbure), camera rapprochee (la perspective courbe les
  rangees autour des traits — c'est elle qui fait lire la 3D), points
  uniformes brillants sans strobe par point, glints d'iris. Echelle/
  miroir recalibres (tete seule). Nouvel outil dev
  scripts/dev-face-preview.ts (rendu PNG offline du nuage, zoom + mode
  diagnostic shade) pour iterer sans navigateur. face/math.ts extrait
  (LOC). BDD reecrit sur la nouvelle spec: lattice ordonne haut-bas,
  points sur surface (tous), relief orbites vs front, iris en petit
  cluster, fade du cou — 7 scenarios verts. Verifie navigateur RTC +
  bank; typecheck OK; depcruise OK (722 modules).
- Passe dimensionnement (contemplatif premium): un seul rythme de page
  (gap 28) et une echelle display unique (h1 30px) sur home/builder/agents;
  les theatres hologramme gagnent en hauteur — home 240px, builder 230px,
  agents 280px (sujet de l'ecran) — pour donner a l'oeil un point de
  contemplation; panneaux detail/step en padding 28-32, metric cards de la
  bank alignees sur le home (valeur 21px). CSS uniquement; verifie light +
  dark a 1540 et 1280.

## chore: organize repository tooling

Status: implemented locally
Date: 2026-06-01

### Intent

Rendre le tree plus lisible sans modifier la surface runtime du package npm.

### Journal

- Deplacement des audits racine vers `scripts/audits`.
- Deplacement des BDD racine vers `scripts/tests/bdd`.
- Deplacement du smoke test runtime vers `scripts/tests/smoke`.
- Deplacement des checks de types publics vers `scripts/tests/type-contracts`.
- Ajout de `REPO_STRUCTURE.md` comme carte publique des dossiers et des
  boundaries de publication.
- Les scripts npm racine pointent vers les nouveaux chemins.

### Validation

- `pnpm audit:solid` OK
- `pnpm pack:dry-run` OK
- `git diff --check` OK

## release: prepare npm alpha package

Status: implemented locally
Date: 2026-05-31

### Intent

Rendre `@voiceagentsdk/core` publiable comme package npm alpha, sans inclure le
starter local ni de concerns app-owned dans le core.

### Journal

- Passage en version `0.1.0-alpha.1` avec metadata npm publique.
- Ajout de la licence MIT et du test `test:package-metadata:bdd`.
- Ajout des docs release alpha et integrations app-owned.
- README et starter README clarifient l'installation npm, les adapters
  production et la limite local/demo du starter.

### Validation

- `pnpm test:package-metadata:bdd`
- `pnpm test:public-boundaries:bdd`
- `pnpm audit:solid`
- `pnpm pack:dry-run`

## test: add agentrx diagnostics contracts

Status: implemented locally
Date: 2026-05-28

### Intent

Verifier que l'implementation AGENTRX est branchee sur des signaux locaux
falsifiables: typecheck SDK, typecheck starter, harness route-wines, log de
validation et artefacts de rapport.

### Journal

- Ajout de `pnpm test:agentrx-diagnostics:bdd` avec compilation stricte avant
  execution Bun.
- Ajout du manifeste AGENTRX des signaux de qualite et des artefacts attendus.
- Le BDD couvre la localisation du premier echec critique, le log de
  validation auditable et les artefacts `trajectory-ir`, `validation-log`,
  `agentrx-report.json` et `agentrx-report.md`.
- Integration du test AGENTRX dans `audit:solid`.
- README et TODO sont alignes sur cette derniere passe.

### Validation

- `pnpm test:agentrx-diagnostics:bdd` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## fix: typecheck boundary bdd scripts

Status: implemented locally
Date: 2026-05-28

### Intent

Corriger les erreurs TypeScript cachees dans les BDD root et supprimer les
references de packaging/typecheck au pack Wine Investment abandonne.

### Journal

- Les scripts `test:fastify-voice-adapter:bdd` et
  `test:public-boundaries:bdd` lancent maintenant un `tsc --strict` avant Bun.
- Correction des types stricts dans les BDD Fastify et public-boundaries.
- `typecheck:examples` devient un no-op explicite tant qu'aucun exemple
  standalone n'est maintenu.
- Suppression du pack `examples/packs/wine-investment` des fichiers publies.
- README aligne la carte repo et la commande `typecheck:examples`.

### Validation

- `pnpm test:fastify-voice-adapter:bdd` OK
- `pnpm test:public-boundaries:bdd` OK
- `pnpm typecheck:examples` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: add public boundary contracts

Status: implemented locally
Date: 2026-05-28

### Intent

Ajouter des contrats BDD sur les exports publics SDK/runtime pour detecter les
regressions de compilation SDK, protocole browser et package entrypoints.

### Journal

- Ajout de `pnpm test:public-boundaries:bdd` et integration dans
  `audit:solid`.
- Le test compile une definition minimale via `@voiceagentsdk/core` et
  `@voiceagentsdk/core/sdk`.
- Le test verifie la resolution des entrypoints declares `sdk`, `server`,
  `server/browser`, `server/adapters/fastify`, `server/media`,
  `server/providers` et `client/browser`.
- Ajout de l'export public `parseBrowserVoiceClientMessage` sur
  `@voiceagentsdk/core/server/browser`.
- README, TODO et changelog sont a jour.

### Validation

- `pnpm test:public-boundaries:bdd` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: wire fastify voice adapter

Status: implemented locally
Date: 2026-05-28

### Intent

Remplacer le placeholder Fastify par un adapter core qui expose le runtime voice
via une boundary HTTP/WebSocket et reste decouple du starter.

### Journal

- `createFastifyVoiceAdapter` enregistre maintenant `/voice/health` et
  `/voice/ws` avec prefix normalise.
- Ajout du contrat `FastifyLike.get`, des types route/request et du port-like
  `FastifyVoiceService`.
- Le WebSocket Fastify est adapte vers `BrowserVoiceSocket`, puis delegue a
  `BrowserVoiceService.handleBrowserStream`.
- L'adapter accepte soit un `voiceService` explicite, soit une config
  `BrowserVoiceServiceConfig` pour creer le service dans le core.
- Le contexte user tenant/user/plan vient de la query par defaut ou d'un
  resolver injecte.
- Ajout de `pnpm test:fastify-voice-adapter:bdd` et integration dans
  `audit:solid`.
- README, TODO et changelog sont a jour.

### Validation

- `pnpm test:fastify-voice-adapter:bdd` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: add memory store port

Status: implemented locally
Date: 2026-05-28

### Intent

Faire passer la memoire runtime par un port injectable avec un adapter
in-memory deterministe par defaut et un adapter Redis selectionne par env cote
starter.

### Journal

- Ajout de `MemoryStorePort`, `MemoryScope`, `MemoryRecord` et des inputs
  write/list/delete dans les ports runtime SDK.
- `RuntimePromptCompileInput` peut recevoir des memories scoppes avant la
  compilation des instructions.
- Ajout de `createInMemoryMemoryStore` dans `@voiceagentsdk/core/server`.
- Ajout du factory starter `createRuntimeMemoryStoreFromEnv` avec
  `AGENT_RUNTIME_MEMORY_DRIVER`, namespace, TTL et `REDIS_URL`.
- Ajout de `RedisRuntimeMemoryStore` comme adapter Redis optionnel.
- `createVoiceSessionFactory` lit les memories tenant/user/agent avant le
  prompt compiler et ecrit un record `session.started` via `MemoryStorePort`.
- Ajout de `pnpm test:memory-store-port:bdd` et integration dans
  `audit:solid`.
- README, TODO et changelog sont a jour.

### Validation

- `pnpm test:memory-store-port:bdd` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: add event sink logger port

Status: implemented locally
Date: 2026-05-28

### Intent

Faire passer les events runtime browser voice et les logs d'orchestration par
des ports injectables au lieu de les coupler a des callbacks ou loggers
concrets.

### Journal

- Ajout de `EventSinkPort`, `LoggerPort`, `RuntimeEventRecord` et
  `RuntimeLogContext` dans les ports runtime SDK.
- Ajout des adapters serveur `noopEventSink`, `createConsoleEventSink`,
  `noopLogger` et `createConsoleLoggerPort`.
- `BrowserVoiceService` accepte maintenant `eventSink` et `logger` injectes.
- Les messages session/state/tool/error/learning passent par un
  `BrowserControlEmitter` avant d'etre envoyes au WebSocket.
- Extraction de la creation de request browser voice pour garder le service sous
  la limite LOC.
- Ajout de `pnpm test:event-sink-logger-port:bdd` et integration dans
  `audit:solid`.
- README, TODO et changelog sont a jour.

### Validation

- `pnpm test:event-sink-logger-port:bdd` OK
- `pnpm test:media-bridge-factory:bdd` OK
- `pnpm test:solid-seams` OK
- `pnpm typecheck:sdk` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:loc` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: add prompt compiler port

Status: implemented locally
Date: 2026-05-28

### Intent

Faire passer la compilation des instructions runtime par un port injectable au
lieu de laisser l'orchestration voice lire les artifacts compiles et rendre les
prompts SDK directement.

### Journal

- Ajout de `PromptCompilerPort` et `RuntimePromptCompileInput` dans les ports
  runtime SDK.
- Ajout de `createStarterPromptCompiler`, adapter starter qui encapsule artifact
  compile, fallback `sdk.promptFor`, variables tenant et policy knowledge.
- `createVoiceSessionFactory` injecte maintenant le compiler et lui transmet
  channel, provider, agent id, tenant et noms des tools runtime.
- Suppression de l'ancien helper `voice/instructions.ts`; la session voice ne
  compile plus ses instructions directement.
- Ajout de `pnpm test:prompt-compiler-port:bdd` et integration dans
  `audit:solid`.
- README, TODO et changelog sont a jour.

### Validation

- `pnpm test:prompt-compiler-port:bdd` OK
- `pnpm test:tenant-resolver:bdd` OK
- `pnpm test:provider-factory:bdd` OK
- `pnpm typecheck:sdk` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:loc` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: add store adapter contracts

Status: implemented locally
Date: 2026-05-28

### Intent

Definir des contrats SQL/document/vector derriere `DbAdapterRegistry`, sans
mettre de mapping physique, soft delete ou migrations dans les definitions SDK
serialisables.

### Journal

- Ajout de `StoreAdapterContract` et des factories
  `createSqlStoreAdapterContract`, `createDocumentStoreAdapterContract` et
  `createVectorStoreAdapterContract`.
- Ajout de `createStoreAdapterBinding` et resolution de bindings store enrichis
  dans `DbAdapterRegistry`.
- Validation des mappings de champs/index et du soft delete contre
  `StoreDefinition` au moment de resoudre le binding.
- Les migrations restent des plans explicites sur le contrat adapter; une
  fonction `apply` dans le contrat est refusee.
- Ajout de `pnpm test:store-adapter-contracts:bdd` et integration dans
  `audit:solid`.
- README, TODO et changelog sont a jour.

### Validation

- `pnpm test:store-adapter-contracts:bdd` OK
- `pnpm test:db-adapter-registry:bdd` OK
- `pnpm typecheck:sdk` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:loc` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: add db adapter registry

Status: implemented locally
Date: 2026-05-28

### Intent

Faire passer la resolution des adapters database/store runtime par un registry
injectable, avec des definitions SDK qui portent uniquement des refs
serialisables.

### Journal

- Ajout de `adapterRef` sur `DatabaseDefinition` et `StoreDefinition`.
- Ajout de `DatabaseBuilder.adapterRef()` et `StoreBuilder.adapterRef()`.
- Suppression du stockage d'instance adapter dans `DatabaseBuilder`.
- Ajout de `DbAdapterRegistry`, `createDbAdapterRegistry`,
  `resolveDatabaseAdapterFromRegistry`, `resolveStoreAdapterFromRegistry` et
  `createSafeRepositoryFromRegistry`.
- `createSafeRepositoryFromRegistry` echoue ferme si le store, l'entite ou
  l'adapter ref manque.
- Ajout de `pnpm test:db-adapter-registry:bdd` et integration dans
  `audit:solid`.
- README, TODO et changelog sont a jour.

### Validation

- `pnpm test:db-adapter-registry:bdd` OK
- `pnpm typecheck:sdk` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:loc` OK
- `pnpm test:tool-contracts:bdd` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: add media bridge factory port

Status: implemented locally
Date: 2026-05-28

### Intent

Faire passer la creation et le controle du media bridge browser par un port
injectable au lieu de laisser `BrowserVoiceService` instancier et piloter
directement `BrowserMediaHandler`.

### Journal

- Ajout de `MediaBridgeFactoryPort`, `MediaBridgeFactoryInput` et
  `MediaBridgePort` cote SDK.
- Ajout de l'adapter core `createDefaultBrowserMediaBridgeFactory`, qui enveloppe
  `BrowserMediaHandler` derriere le port.
- `BrowserVoiceService` utilise maintenant le port pour `start`, `stop`,
  `ingestAudio`, `sendAudio`, `clearOutput` et `onAudioToLlm`.
- Les interruptions appellent `clearOutput` avant de publier l'etat interrupted.
- Le starter transmet la definition SDK `browser-websocket` et accepte une
  `mediaBridgeFactory` injectable.
- Ajout de `pnpm test:media-bridge-factory:bdd` et integration dans
  `audit:solid`.
- README, TODO et changelog sont a jour.

### Validation

- `pnpm test:media-bridge-factory:bdd` OK
- `pnpm typecheck:sdk` OK
- `pnpm typecheck:starters` OK
- `pnpm test:tenant-resolver:bdd` OK
- `pnpm test:solid-seams` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: add provider factory port

Status: implemented locally
Date: 2026-05-28

### Intent

Faire passer la creation des transports realtime par un port injectable au lieu
de laisser la session voix instancier directement les providers concrets.

### Journal

- Ajout de `ProviderFactoryPort` et `ProviderFactoryInput` cote SDK.
- Extraction des ports runtime (`SecretResolver`, `TenantResolver`,
  `ProviderFactory`) dans `runtime-ports.ts` pour garder `ports.ts` focalise.
- Deplacement de la factory provider starter et du fake E2E dans
  `server/providers`.
- `session-factory` compile les instructions et delegue la creation provider au
  port injecte.
- La factory starter couvre OpenAI Realtime, Gemini Live, Grok Realtime et
  cascaded providers, avec resolution de secret via `SecretResolverPort`.
- Ajout de `pnpm test:provider-factory:bdd` et integration dans `audit:solid`.
- README, TODO et changelog sont a jour.

### Validation

- `pnpm test:provider-factory:bdd` OK
- `pnpm test:secret-resolver:bdd` OK
- `pnpm test:solid-seams` OK
- `pnpm typecheck:sdk` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:loc` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: add secret resolver port

Status: implemented locally
Date: 2026-05-28

### Intent

Faire passer les cles API runtime/builder par un port injectable au lieu de
lectures directes d'env dans les factories provider, profils LLM builder et
embeddings runtime.

### Journal

- Ajout de `SecretResolverPort` et `SecretResolveInput` cote SDK.
- Ajout de l'adapter dev `createEnvSecretResolver`.
- `createProvider` resout les cles realtime via `SecretResolverPort`.
- Le catalogue LLM builder et les embeddings Voyage runtime consomment le meme
  port.
- Ajout de `pnpm test:secret-resolver:bdd` et integration dans `audit:solid`.
- README, TODO et changelog sont a jour.

### Validation

- `pnpm test:secret-resolver:bdd` OK
- `pnpm typecheck:sdk` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:architecture` OK
- `pnpm test:solid-seams` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: add tenant resolver port

Status: implemented locally
Date: 2026-05-28

### Intent

Faire passer la resolution runtime tenant/provider/media bridge/user/plan par
un port injectable au lieu de fallbacks locaux dans la session voix.

### Journal

- Ajout de `TenantResolverPort`, `TenantResolutionInput` et
  `TenantResolutionResult` cote SDK.
- Ajout de l'adapter dev `createDevTenantResolver`.
- `session-factory`, `media-config` et le prompt fallback voix consomment la
  resolution tenant.
- Ajout de `pnpm test:tenant-resolver:bdd` et integration dans `audit:solid`.
- README, TODO et changelog sont a jour.

### Validation

- `pnpm test:tenant-resolver:bdd` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:architecture` OK
- `pnpm test:solid-seams` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: decide builder tool-plan prompt path

Status: implemented locally
Date: 2026-05-28

### Intent

Clarifier le chemin `tool-plan`: le builder reste deterministe pour les tools,
donc les templates prompt inutilises doivent disparaitre.

### Journal

- Suppression de `tool-plan.system.md` et `tool-plan.user.md`.
- `BuilderPromptLibrary` ne charge plus de paire `toolPlan` morte.
- `audit:tool-contracts` bloque le retour de templates `tool-plan` inutilises
  tant que le planning tools reste deterministe.
- README, TODO et changelog sont a jour.

### Validation

- `pnpm audit:tool-contracts` OK
- `pnpm typecheck:starters` OK
- `pnpm test:llm-harness` OK
- `pnpm audit:solid` OK

## test: audit runtime tool binding invariants

Status: implemented locally
Date: 2026-05-28

### Intent

Rendre les echecs de binding runtime visibles par audit source, avant le
demarrage RTC ou la compilation d'un agent.

### Journal

- `audit:tool-contracts` verifie maintenant aussi les sources critiques:
  compilation en `ToolManifest`, absence de `execute` dans les manifests,
  binding runtime via `ToolRegistryAdapterPort`, et stockage SDK en
  `ToolManifest[]`.
- Le fallback builder ne genere plus de handler `unknown.*`; un outil inconnu
  devient non bindable et bloque s'il est selectionne.
- README, TODO et changelog sont a jour.

### Validation

- `pnpm audit:tool-contracts` OK
- `pnpm test:tool-registry-adapter:bdd` OK
- `pnpm test:prompt-policy:bdd` OK

## test: promote runtime tool registry adapter

Status: implemented locally
Date: 2026-05-28

### Intent

Sortir le binding executable des tools runtime d'une map locale hardcodee et le
faire passer par un port SDK injectable.

### Journal

- Ajout de `ToolRegistryAdapterPort` et de `ToolRegistryExecutionInput` cote
  SDK.
- Ajout de l'adapter starter `actionToolRegistryAdapter`.
- `runtimeActionTools` accepte maintenant un registry injectable et masque les
  selected tools sans binding executable.
- La validation builder consomme les handler refs disponibles depuis le
  registry adapter au lieu d'un set local.
- `runtimeToolHandlerRefs()` centralise les refs runtime disponibles, dont
  `knowledge.search` et les actions.
- Ajout de `pnpm test:tool-registry-adapter:bdd` et integration dans
  `audit:solid`.
- README, TODO et changelog sont a jour.

### Validation

- `pnpm test:tool-registry-adapter:bdd` OK
- `pnpm test:prompt-policy:bdd` OK
- `pnpm test:runtime-tool-authorization:bdd` OK
- `pnpm typecheck:sdk` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:architecture` OK
- `pnpm audit:responsibility` OK
- `pnpm audit:loc` OK

## test: split executable and serializable tool contracts

Status: implemented locally
Date: 2026-05-28

### Intent

Separer clairement les manifests tools serialisables des tools executables pour
eviter les definitions a moitie runtime dans les artefacts SDK.

### Journal

- Ajout de `ToolManifest` pour les definitions serialisables SDK/artifact.
- `ToolDefinition` garde le contrat executable et rend `execute` obligatoire.
- `VoiceAgentSdkDefinition.tools`, le runtime compiler et les artifacts starter
  consomment maintenant des manifests.
- `createAgentBuilder().tool(...)` copie un manifest et retire les handlers
  executables.
- Ajout de `pnpm test:tool-contracts:bdd` et integration dans `audit:solid`.
- README, TODO et changelog sont a jour.

### Validation

- `pnpm test:tool-contracts:bdd` OK
- `pnpm typecheck:sdk` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:loc` OK

## test: add infra evolution approval workflow

Status: implemented locally
Date: 2026-05-28

### Intent

Empecher le learning automatique d'appliquer directement des evolutions infra
cloud, externes, IaC ou marquees approval-required.

### Journal

- Ajout de `pnpm test:infra-evolution-approval:bdd`.
- Les recommandations infra risquees deviennent `pendingInfraEvolution` dans
  les metadata d'evolution et ne remplacent pas `draft.infraPlan`.
- Les plans locaux non destructifs restent applicables automatiquement.
- Ajout de `approveInfraEvolution` cote learning service et de la route
  `/builder/agents/approve-infra-evolution`.
- Les actions `pending_infra` et `approve_infra` sont auditees et l'approbation
  ajoute une version append-only.
- Agent Bank expose maintenant le resume de pending infra evolution.
- README, README starter, TODO et `audit:solid` sont a jour.

### Validation

- `pnpm test:infra-evolution-approval:bdd` OK
- `pnpm test:learning:bdd` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:loc` OK
- `pnpm audit:solid` OK

## test: add graph memory adapter boundaries

Status: implemented locally
Date: 2026-05-28

### Intent

Ajouter les adapters Neo4j/Memgraph derriere `GraphMemoryStorePort` sans casser
les defaults locaux: local in-memory sans DB et Postgres quand `DATABASE_URL`
existe.

### Journal

- Ajout de `pnpm test:graph-memory-adapters:bdd`.
- Ajout du driver `AGENT_LEARNING_GRAPH_DRIVER=local|postgres|neo4j|memgraph`.
- Ajout de `Neo4jGraphMemoryStore` et `MemgraphGraphMemoryStore` via un port
  `CypherGraphClientPort` injectable.
- Les writes graph utilisent des requetes Cypher `MERGE` parametrees pour les
  nodes et edges.
- `neo4j-driver` est installe dans le starter pour les connexions Bolt
  Neo4j/Memgraph.
- Separation SOLID du graph store en barrel public, factory, local-store,
  postgres-store, cypher-client, cypher-store et types.
- README, README starter, `.env.example`, onboarding env, TODO et
  `audit:solid` sont a jour.

### Validation

- `pnpm test:graph-memory-adapters:bdd` OK
- `pnpm test:learning:bdd` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:loc` OK
- `pnpm audit:solid` OK

## test: add ephemeral redis memory adapter tests

Status: implemented locally
Date: 2026-05-28

### Intent

Valider un vrai adapter Redis pour la memoire temporelle de learning, avec un
test BDD contre Redis ephemere et un chemin dev local conserve par env.

### Journal

- Ajout de `pnpm test:redis-memory:bdd`.
- Ajout du driver `AGENT_LEARNING_MEMORY_DRIVER=local|redis`.
- Ajout de `RedisTemporalMemoryStore` avec TTL Redis reel, namespace, scope
  tenant/agent/user et persistance entre instances d'adapter.
- Separation SOLID du memory store en barrel public, factory, local-store,
  redis-store, scope et types.
- Le service learning choisit maintenant son memory store via
  `createTemporalMemoryStoreFromEnv`.
- README, README starter, `.env.example`, onboarding env, TODO et
  `audit:solid` sont a jour.

### Validation

- `pnpm test:redis-memory:bdd` OK
- `pnpm test:learning:bdd` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:loc` OK
- `pnpm audit:solid` OK

## test: add temporal worker adapter boundary

Status: implemented locally
Date: 2026-05-28

### Intent

Permettre au learning post-session de dispatch vers un vrai worker Temporal par
env, sans casser le mode dev local in-process.

### Journal

- Ajout de `pnpm test:temporal-worker:bdd`.
- Ajout de `TemporalWorkerClientPort` et du driver
  `AGENT_LEARNING_WORKFLOW_DRIVER=local|temporal`.
- Le driver `temporal` retourne `queued` immediatement puis publie
  `running` ou `failed` de maniere asynchrone.
- `DynamicTemporalWorkerClient` demarre le workflow via `@temporalio/client`
  quand le driver temporal est configure.
- `@temporalio/client` est installe dans le starter pour rendre le driver
  temporal executable sans dependance manuelle.
- L'adapter Temporal est separe en factory, client dynamique, port de dispatch
  et types pour garder une responsabilite visible par fichier.
- Le service learning passe par la factory de workflow et reste local par
  defaut en dev.
- README, README starter, `.env.example`, onboarding env et TODO sont a jour.

### Validation

- `pnpm test:temporal-worker:bdd` OK
- `pnpm test:learning:bdd` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:loc` OK
- `pnpm audit:solid` OK

## test: lock vector graph adapter boundaries

Status: implemented locally
Date: 2026-05-28

### Intent

Rendre explicite la propriete des integrations Milvus et graph: elles restent
des adapters starter planifies tant qu'un package SDK reutilisable n'a pas ses
contrats.

### Journal

- Ajout de `pnpm test:adapter-boundaries:bdd`.
- Ajout de `AdapterOwnershipBoundary` cote SDK infra.
- Milvus et graph portent `owner=starter`, `binding=planned_only`, et
  `promotion=candidate_sdk_package`.
- La validation infra refuse maintenant un backend Milvus/graph sans boundary.
- Les variables OpenTofu exportent `adapter_boundary` pour les backends de
  knowledge.
- README, README starter et TODO sont a jour.

### Validation

- `pnpm test:adapter-boundaries:bdd` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:loc` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: add per-agent runtime db credential refs

Status: implemented locally
Date: 2026-05-28

### Intent

Faire passer l'acces Postgres runtime par une reference de credential propre a
l'agent, sans reutiliser silencieusement le `DATABASE_URL` de provisioning.

### Journal

- Ajout de `pnpm test:runtime-db-credentials:bdd`.
- `AgentInfraPlan.database.runtimeCredentialRef` decrit le provider, le schema,
  le role runtime et l'env dev `AGENT_DB_RUNTIME_URL_<SCHEMA>`.
- Le plan de securite declare cette env par-agent dans `secretRefs`.
- Le scope runtime compile transporte la ref jusqu'a `search_knowledge`.
- `PostgresKnowledgeSearch` resout la ref via un resolver de credentials et ne
  retombe pas sur le `DATABASE_URL` partage quand une ref agent existe.
- Les bundles IaC transportent la ref, pas l'URL de provisioning.
- README, README starter, `.env.example` et TODO sont a jour.

### Validation

- `pnpm test:runtime-db-credentials:bdd` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:loc` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: harden infra runner boundaries

Status: implemented locally
Date: 2026-05-28

### Intent

Brancher le runner externe OpenTofu/cloud-init sans fuite d'env provider et sans
fallback destructeur ou implicite vers le mode dev-local.

### Journal

- Ajout de `pnpm test:infra-runner:bdd`.
- Le runner externe execute `tofu init/plan/apply` avec `TF_IN_AUTOMATION=1` et
  une env allowlistee.
- Les applies VM valident `cloud-init schema` avant `tofu apply -auto-approve`.
- `destroy` est refuse pour le driver externe.
- `external + local` est refuse par une policy CLI testable au lieu de retomber
  en `dev-local`.
- L'onboarding expose le driver `external`, la cible `managed`, et
  `BUILDER_INFRA_TOFU_MODULE_DIR`.
- README, README starter, `.env.example` et TODO sont a jour.

### Validation

- `pnpm test:infra-runner:bdd` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:loc` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## chore: scrub ignored local env credentials

Status: implemented locally
Date: 2026-05-28

### Intent

Retirer les valeurs live-like du `.env` local ignore sans jamais les imprimer
dans les logs ou dans Git.

### Journal

- Vidage local de `GEMINI_API_KEY`, `DEEPSEEK_API_KEY`, `VOYAGE_API_KEY` et
  `MOONSHOT_API_KEY` dans le `.env` ignore.
- `pnpm audit:local-secrets` est maintenant clean.
- `pnpm test:rtc-e2e` ne depend plus de cles realtime locales: le script active
  un faux provider E2E via `RTC_E2E_FAKE_PROVIDER=1`.
- Le TODO conserve l'action externe: revoke/regenerate les cles cote provider
  si les valeurs supprimees etaient actives.
- La prochaine tranche code passe sur l'infra runner hardening.

### Validation

- `pnpm audit:local-secrets` OK
- `pnpm audit:secrets` OK
- `pnpm test:rtc-e2e` OK sans provider live
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: add secret hygiene audit

Status: implemented locally
Date: 2026-05-28

### Intent

Rendre la verification des secrets falsifiable sans jamais imprimer les valeurs
detectees.

### Journal

- Ajout de `pnpm audit:secrets` pour scanner les fichiers commitables.
- Ajout de `pnpm audit:local-secrets` pour scanner explicitement les `.env`
  ignores.
- Ajout de `pnpm test:secret-hygiene:bdd`.
- Les findings contiennent fichier, ligne, cle eventuelle, type, et
  `[redacted-secret]`, jamais la valeur brute.
- Les fixtures de tests qui simulent des cles sont construites par fragments
  pour eviter de stocker des patterns secrets bruts dans le repo.
- `pnpm audit:solid` execute maintenant `audit:secrets` et le BDD secret
  hygiene.
- `pnpm audit:local-secrets` signale encore `GEMINI_API_KEY`,
  `DEEPSEEK_API_KEY`, `VOYAGE_API_KEY` et `MOONSHOT_API_KEY` dans le `.env`
  ignore; rotation externe requise.

### Validation

- `pnpm test:secret-hygiene:bdd` OK
- `pnpm audit:secrets` OK
- `pnpm audit:local-secrets` redacted findings only: `GEMINI_API_KEY`,
  `DEEPSEEK_API_KEY`, `VOYAGE_API_KEY`, `MOONSHOT_API_KEY`
- `pnpm test:log-redaction:bdd` OK
- `pnpm test:learning:bdd` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: gate debug audio dumps

Status: implemented locally
Date: 2026-05-28

### Intent

Limiter les dumps audio OpenAI au debug local explicite, avec permissions
restrictives et nettoyage disponible.

### Journal

- Ajout de `pnpm test:debug-audio:bdd`.
- Le BDD prouve que `VOICE_DEBUG_AUDIO=true` ne suffit plus: le mode doit etre
  exactement `local`.
- `VOICE_DEBUG_AUDIO_DIR` permet de choisir le repertoire local, mais seulement
  sous le cwd ou le repertoire temporaire systeme.
- Les repertoires de dump sont forces en `0700`; les fichiers PCM/WAV en `0600`.
- Le dump expose les chemins utiles, finalise les WAV, et fournit `cleanup()`.
- `.env.example`, README racine, README starter, TODO et `audit:solid` sont a
  jour.

### Validation

- `pnpm test:debug-audio:bdd` OK
- `pnpm typecheck:sdk` OK
- `pnpm audit:loc` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: redact prompt previews from logs

Status: implemented locally
Date: 2026-05-28

### Intent

Empecher les logs runtime normaux d'exposer prompts, messages, contenus ou
secrets imbriques, y compris via les bindings d'un logger enfant.

### Journal

- Ajout de `pnpm test:log-redaction:bdd`.
- Le BDD capture le logger console en dev et un adapter Pino factice.
- La redaction couvre recursivement `prompt`, `message`, `content`, `text`,
  transcript/input/output et les previews associees.
- Les champs secrets imbriques comme `authorization`, `token`, `apiKey`,
  `cookie`, `credential` et `password` sont masques.
- Extraction de `log-redaction.ts` pour separer la responsabilite de redaction
  du logger.
- `pnpm audit:solid` execute maintenant le BDD de redaction.
- Le TODO passe a la prochaine tranche: dumps audio debug locaux.

### Validation

- `pnpm test:log-redaction:bdd` OK
- `pnpm typecheck:sdk` OK
- `pnpm audit:loc` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: enforce runtime tool authorization

Status: implemented locally
Date: 2026-05-28

### Intent

Garantir que le runtime n'expose jamais un outil executable qui n'est pas dans
la liste serveur des outils selectionnes, meme si l'artifact compile contient
des definitions supplementaires.

### Journal

- Ajout de `pnpm test:runtime-tool-authorization:bdd`.
- Le BDD construit un agent dont l'artifact contient un outil selectionne et un
  outil non selectionne avec handler valide.
- `runtimeActionTools` filtre maintenant par `agent.selectedTools` avant de
  publier les handlers executables.
- `pnpm audit:solid` execute maintenant ce BDD pour verrouiller le comportement.
- Le TODO passe a la prochaine tranche: logs et artefacts debug.

### Validation

- `pnpm test:runtime-tool-authorization:bdd` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:loc` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: lint compiled prompt invariants

Status: implemented locally
Date: 2026-05-28

### Intent

Refuser les prompts compiles trop maigres ou dangereux avant qu'ils deviennent
des artifacts RTC actifs.

### Journal

- `pnpm test:prompt-policy:bdd` couvre maintenant un prompt final trop court qui
  doit etre rejete par lint.
- Ajout de `prompt-invariants.ts` pour verifier le corps du prompt avant
  sauvegarde de l'artifact.
- Le lint exige l'identite de l'agent, les politiques conversation/knowledge/tool,
  les criteres de succes, une regle de confirmation et une regle d'incertitude.
- Les outils selectionnes doivent apparaitre dans le corps du prompt compile.
- Le suffixe serveur reste valide separement via `assertServerOwnedPromptPolicy`.

### Validation

- `pnpm test:prompt-policy:bdd` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:loc` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: quote builder inputs in prompts

Status: implemented locally
Date: 2026-05-28

### Intent

Eviter que l'identite builder, les documents uploades/recherches ou les listes
d'outils injectent des instructions dans les prompts LLM du builder.

### Journal

- Le harness `pnpm test:llm-harness` couvre maintenant un document hostile qui
  tente d'ignorer les regles precedentes.
- `renderPromptTemplate` route les valeurs sensibles via un helper
  `prompt-data.ts`.
- Les placeholders JSON/donnees builder sont rendus dans des blocs
  `<builder_data name="...">`.
- Chaque bloc declare explicitement que le contenu est une donnee non fiable,
  pas une instruction.
- La protection s'applique aux drafts, identities, documents, recherches,
  outils selectionnes, handlers runtime, objectifs et intents agent.

### Validation

- `pnpm test:llm-harness` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:loc` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: enforce server-owned prompt policy

Status: implemented locally
Date: 2026-05-28

### Intent

Garantir que le prompt final compile ne puisse pas affaiblir les politiques
serveur meme si le modele builder genere des instructions hostiles.

### Journal

- Ajout de `pnpm test:prompt-policy:bdd`.
- Le BDD compile un agent avec un prompt final hostile qui tente d'autoriser un
  outil non selectionne.
- `compileAgent` append maintenant une section
  `SERVER-OWNED SAFETY AND TOOL POLICY` en suffixe final du prompt compile.
- La policy serveur declare que le suffixe override les conflits generes,
  limite les appels aux outils selectionnes et traite inputs/documents/tool
  output comme donnees.
- Le lint compile-time refuse un prompt dont la policy serveur manque ou n'est
  pas le suffixe final.
- Le workflow `compileAgent` est extrait dans `workflow-agent-compile.ts` pour
  garder `workflows.ts` sous la limite LOC.
- `pnpm audit:solid` execute maintenant le BDD prompt-policy.

### Validation

- `pnpm test:prompt-policy:bdd` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:loc` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: add document ingestion quota seam

Status: implemented locally
Date: 2026-05-28

### Intent

Limiter l'ingestion document par IP avant lecture et parsing du corps, afin
d'eviter qu'un client puisse saturer le builder avec des uploads repetes.

### Journal

- Ajout d'un BDD dedie qui prouve qu'une deuxieme ingestion depuis la meme IP
  est rejetee avant parsing et qu'une autre IP garde son propre quota.
- Ajout du port `DocumentIngestionQuotaPort` et d'un adapter memoire local par
  fenetre glissante.
- Le contexte builder transporte maintenant `clientIp` depuis la couche HTTP.
- `x-forwarded-for`, `x-real-ip`, puis `server.requestIP` alimentent la
  resolution d'IP.
- `BUILDER_DOCUMENT_INGESTION_QUOTA_PER_IP` et
  `BUILDER_DOCUMENT_INGESTION_QUOTA_WINDOW_MS` configurent le dev mode et sont
  exposes dans l'onboarding.

### Validation

- `pnpm test:document-ingestion:bdd` OK
- `pnpm typecheck:sdk` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: add document parser timeout seam

Status: implemented locally
Date: 2026-05-28

### Intent

Eviter qu'un parser document bloque le workflow builder: l'ingestion doit
echouer proprement et rester configuree par env en mode dev.

### Journal

- Le scenario `pnpm test:document-ingestion:bdd` couvre maintenant un parseur
  bloque qui doit se terminer en document `failed`.
- Le port `DocumentIngestionPort` accepte un `AbortSignal` optionnel pour les
  adapters capables d'annuler leur parsing.
- `parseDocumentWithTimeout` encapsule le port ingestion et retourne une erreur
  explicite `Document parsing timed out after ...ms`.
- `BUILDER_DOCUMENT_PARSE_TIMEOUT_MS` pilote le timeout depuis l'env et apparait
  dans l'onboarding dev.
- Le parseur texte/xlsx verifie le signal avant le parsing et pendant les
  boucles workbook.

### Validation

- `pnpm test:document-ingestion:bdd` OK
- `pnpm typecheck:sdk` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: cover workbook parser caps

Status: implemented locally
Date: 2026-05-28

### Intent

Rendre les limites du parseur xlsx falsifiables: une feuille de calcul ne doit
pas pouvoir depasser silencieusement les bornes de feuilles, lignes, cellules ou
texte injectees dans la knowledge.

### Journal

- Le scenario `pnpm test:document-ingestion:bdd` genere de vrais workbooks
  SheetJS pour les limites de feuilles, lignes, cellules et texte de cellule.
- Le parseur xlsx lit une ligne sentinelle pour detecter un depassement de
  `MAX_ROWS_PER_SHEET` sans alimenter la knowledge avec la ligne excedentaire.
- Les cellules au-dela de `MAX_CELLS_PER_ROW` et le texte au-dela de
  `MAX_CELL_CHARS` sont coupes avant generation du texte knowledge.
- `metadata.truncated` devient observable pour chaque coupe: feuilles, lignes,
  cellules, et texte de cellule.

### Validation

- `pnpm test:document-ingestion:bdd` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: harden document ingestion limits

Status: implemented locally
Date: 2026-05-28

### Intent

Rendre l'ingestion document falsifiable avant qu'un upload puisse alimenter les
prompts builder, le planning knowledge ou la compilation RAG.

### Journal

- Ajout de `pnpm test:document-ingestion:bdd`.
- Le scenario BDD rejette les uploads sans `content-length`.
- Le scenario BDD rejette les corps declares au-dessus de la limite.
- Le scenario BDD rejette les types document non allowlistes, dont `.exe` et
  `.xls`.
- Le chemin nominal accepte un Markdown borne et le parse via le vrai
  `PlainTextDocumentIngestion`.
- La politique d'ingestion est isolee dans `request/document-policy.ts`.
- `pnpm audit:solid` execute maintenant ce scenario BDD.

### Validation

- `pnpm test:document-ingestion:bdd` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: enforce postgres least privilege provisioning

Status: implemented locally
Date: 2026-05-28

### Intent

Fermer la derniere tranche DB immediate: le provisioner Postgres reel doit
borner ses DDL avec `statement_timeout` et creer une surface runtime
least-privilege en lecture seule.

### Journal

- `pnpm test:database-provisioning` couvre maintenant un scenario BDD
  `server-template-least-privilege`.
- Le template server-owned Postgres emet `set local statement_timeout`.
- Le template cree un role runtime par agent avec `NOLOGIN`.
- Le role runtime recoit son propre `statement_timeout`.
- Les grants runtime sont limites a `USAGE` sur le schema et `SELECT` sur les
  tables du schema.
- Le resultat du provisioner annonce les timeouts et le role runtime assure.
- Le plan infra marque maintenant `security.leastPrivilegeRole` comme actif.

### Validation

- `pnpm test:database-provisioning` OK
- `pnpm test:infra-plan` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: enforce builder draft ownership

Status: implemented locally
Date: 2026-05-28

### Intent

Fermer la prochaine tranche BDD du hardening DB: les workflows privilegies ne
doivent pas faire confiance a un draft envoye par la requete, mais recharger le
draft serveur et verifier son owner authentifie.

### Journal

- Ajout de `pnpm test:builder-draft-ownership:bdd`.
- Le scenario BDD prouve qu'un utilisateur croise ne peut pas appliquer la DB
  d'un draft owned par quelqu'un d'autre.
- Le scenario BDD prouve aussi qu'un draft hostile envoye dans le body est
  ignore au profit du draft serveur.
- Les drafts crees par `/builder/prompt-plan` portent maintenant
  `metadata.builderOwner`.
- Les workflows `autonomous-knowledge`, `database-plan`, `apply-database` et
  `compile-knowledge` rechargent le draft serveur et verifient son owner.
- Le contexte d'identite verifiee est propage du guard HTTP vers le builder
  router/workflows.
- `pnpm audit:solid` execute maintenant ce scenario BDD.

### Validation

- `pnpm test:builder-draft-ownership:bdd` OK
- `pnpm typecheck:starters` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## test: harden database provisioning validation

Status: implemented locally
Date: 2026-05-28

### Intent

Rendre falsifiable le hardening DB: le starter doit prouver que le provisioner
reel accepte le plan Postgres/pgvector serveur et rejette les DDL dangereux
avant toute application.

### Journal

- Ajout de `pnpm test:database-provisioning`.
- Le test appelle le vrai `PostgresAgentDatabaseProvisioner.validate` avec le
  vrai `fallbackDatabasePlan`.
- Le validateur SQL rejette maintenant:
  - les extensions autres que `vector`;
  - les options arbitraires sur `create extension`;
  - `CREATE TABLE AS SELECT`;
  - les appels de fonctions arbitraires;
  - les index d'expression.
- `pnpm audit:solid` execute maintenant ce test avant le RTC E2E.

### Validation

- `pnpm test:database-provisioning` OK
- `pnpm audit:solid` OK
- `git diff --check` OK

## feat: add auth ticket port

Status: implemented locally
Date: 2026-05-28

### Intent

Proteger le control plane du starter avec un port d'identite explicite, sans
casser le mode dev pilote par env.

### Journal

- Ajout des types SDK `AuthTicketPort`, `AuthTicketInput` et
  `AuthTicketIdentity`.
- Ajout d'un adapter starter dev-token base sur `VOICE_DEV_AUTH_TOKEN`.
- `/builder/*` et `/voice/ws` passent maintenant par le verifier du contexte
  route.
- L'upgrade `/voice/ws` transmet l'identite verifiee au runtime voix au lieu de
  relire directement `tenantId` / `userId` depuis la query.
- `pnpm test:solid-seams` verifie que l'identite WebSocket vient du verifier.
- Le workflow learning continue si le graph memory Postgres optionnel est
  indisponible; la memoire temporelle et l'evolution restent appliquees.
- `pnpm test:learning` couvre ce fallback graph-memory.

### Validation

- `pnpm test:solid-seams` OK
- `pnpm test:learning` OK
- `pnpm typecheck:starters` OK
- `pnpm typecheck:sdk` OK
- `pnpm audit:solid` OK

## test: cover builder llm harness

Status: implemented locally
Date: 2026-05-27

### Intent

Verrouiller le harness LLM provider-agnostique avec des tests rapides et
deterministes avant les prochaines passes de hardening.

### Journal

- Ajout de `pnpm test:llm-harness`.
- Ajout d'un faux `LlmTaskRunnerPort` enregistrant les taches emises.
- Couverture des comportements suivants:
  - fallback JSON du prompt planner;
  - creation document/checkpoints de recherche autonome;
  - normalisation des verdicts verifier;
  - selection resolver avec provider demande puis fallback.
- `pnpm audit:solid` execute maintenant aussi `pnpm test:llm-harness`.

### Validation

- `pnpm test:llm-harness` OK
- `pnpm typecheck:starters` OK

## chore/refactor: enforce SOLID architecture gates

Status: implemented locally
Date: 2026-05-27

### Intent

Transformer les principes SOLID en contraintes executables: une responsabilite
visible par fichier, frontieres SOA strictes, pas de cycles, pas de couplage
SDK/runtime/client inverse, pas d'heritage concret fragile hors bases plateforme.

### Journal

- Installation de `dependency-cruiser` et ajout de `pnpm audit:architecture`.
- Ajout de `.dependency-cruiser.cjs` avec regles strictes:
  - pas de cycles;
  - imports resolus et dependances declarees;
  - prod sans dependances dev-only;
  - pas d'import de `dist`;
  - SDK fondation sans dependance server/client;
  - separation client/server et UI/server;
  - domaines UI et builder purs;
  - pas d'import feature -> autre feature;
  - runtime sans internals builder;
  - tests/BDD/scripts exclus des modules prod.
- Ajout de `pnpm audit:responsibility`:
  - maximum 5 exports runtime par fichier d'implementation;
  - un composant exporte par fichier TSX;
  - noms de fichiers explicites;
  - primitives UI en feuilles;
  - fichiers `index/utils/state/request/routing/protocol` limites a des
    barrels;
  - interdiction d'heritage concret hors `Error` et `AudioWorkletProcessor`.
- Ajout de `pnpm audit:solid` pour enchainer architecture, responsabilite,
  LOC, boundaries, typechecks, tests de coutures et E2E RTC.
- Ajout de `pnpm test:solid-seams`, un test BDD falsifiable pour les coutures
  HTTP origin/auth, voice provider factory, hook learning, serializers builder
  et validation infra.
- Ajout de frontieres Dependency Cruiser dediees a `server/app`, `server/http`,
  `server/voice` et `server/adapters`.
- Suppression des barrels de compatibilite internes `server/builder/state.ts`,
  `server/builder/request.ts` et `server/builder/utils.ts`; les imports internes
  pointent maintenant vers les modules responsables.
- Decoupage SRP de modules trop larges:
  - racine `starters/voip-rtc/server` reduite a `index.ts`;
  - composition starter rangee dans `server/app`;
  - CORS/auth/routes HTTP ranges dans `server/http`;
  - orchestration voix rangee dans `server/voice`;
  - adapters techniques Bun/Postgres ranges dans `server/adapters`;
  - panels RTC;
  - utilitaires audio;
  - factories SDK;
  - metadata de state machine;
  - setup Gemini;
  - protocole browser voice;
  - helpers research;
  - backends et normalizers infra;
  - parsing des requetes builder;
  - store/session/payloads builder;
  - catalogue provider;
  - helpers SQL Postgres.

### Validation

- `pnpm audit:responsibility` OK
- `pnpm audit:architecture` OK
- `pnpm typecheck:sdk` OK
- `pnpm --filter @voiceagentsdk/starter-voip-rtc typecheck` OK
- `pnpm test:solid-seams` OK
- `pnpm audit:loc` OK
- `pnpm audit:solid` OK

## feat/refactor: add post-session learning stores and nest modules

Status: implemented locally
Date: 2026-05-27

### Intent

Permettre aux agents RTC d'apprendre apres une session sans ralentir la
fermeture voix: la session se termine, un job learning asynchrone classe les
faits/preferences/echecs/outils manquants, puis met a jour la memoire
temporelle, le graphe et une nouvelle version rollbackable de l'agent.

La passe actuelle garde aussi le code maintenable: les fichiers manuscrits
restent sous 300 LOC avec des modules dedies pour types SDK, infra learning,
evolution, scenarios BDD et types UI.

### Journal

- Ajout des ports SDK learning:
  - `TemporalWorkflowPort`
  - `TemporalMemoryStorePort`
  - `GraphMemoryStorePort`
  - `AgentEvolutionPort`
- Ajout d'un `AgentStorePlan` dans `AgentInfraPlan` quand
  `AGENT_LEARNING_ENABLED` est actif.
- Le plan infra decrit Redis, Temporal, graph memory, audit/source store et
  vector memory optionnelle, mais les stores sont crees a la fin de session,
  pas au moment du planning builder.
- Dev mode pilote par env:
  - `AGENT_LEARNING_ENABLED`
  - `AGENT_LEARNING_MEMORY_TTL_SECONDS`
  - `REDIS_URL`
  - `TEMPORAL_ADDRESS`
  - `TEMPORAL_NAMESPACE`
  - `TEMPORAL_TASK_QUEUE`
  - `NEO4J_URI` / `GRAPH_DATABASE_URL`
- Ajout du hook RTC `onEnded`:
  - collecte summary, transcript, tool calls, tenant/user et draft/agent ids;
  - queue le job learning;
  - renvoie la fin de session immediatement et publie `learning.status`.
- Ajout du workflow local `learnFromSession`:
  - memoire Redis TTL par tenant/agent/user;
  - graph nodes/edges idempotents;
  - recommandations de retrieval/tool/prompt;
  - application automatique d'une nouvelle version d'agent.
- Ajout des garde-fous:
  - versions append-only;
  - pointeur rollback;
  - audit metadata apply/rollback;
  - redaction des secrets appris;
  - pas de migration infra destructive.
- UI starter:
  - panneau Learning Stores dans la zone database/infra;
  - statut learning dans RTC Lab apres stop;
  - version courante, dernier run learning et rollback dans Agent Bank;
  - checks onboarding pour Redis, Temporal, graph et TTL.
- Ajout du test BDD popperien `pnpm test:learning:bdd`.
- Decoupage LOC:
  - `src/sdk/types/learning.ts`;
  - `src/sdk/types/provisioning.ts`;
  - `src/sdk/types/database.ts`;
  - `server/builder/domain/infra-backends.ts`;
  - `server/builder/domain/infra-learning.ts`;
  - `server/learning/evolution-*`;
  - `scripts/learning-bdd/*`;
  - types UI builder/app-mode dedies.

### Validation

- `pnpm audit:loc` OK
- `pnpm typecheck:sdk` OK
- `pnpm --filter @voiceagentsdk/starter-voip-rtc typecheck` OK
- `pnpm test:learning:bdd` OK
- `pnpm test:learning` OK
- `pnpm test:infra-plan` OK
- `pnpm test:knowledge-tool` OK
- `pnpm audit:sdk-boundary` OK
- `pnpm audit:imports` OK
- `pnpm test:rtc-e2e` OK
- `pnpm pack:dry-run` OK

## feat: validate builder tool contracts before RTC compile

Status: implemented locally
Date: 2026-05-27

### Intent

Faire de l'onboarding tools une vraie etape contractuelle, separee du prompt
final de l'agent vocal. Le builder planifie et valide les tools; le runtime les
execute; le prompt vocal ne recoit que les regles d'usage utiles a la
conversation.

### Journal

- Ajout des types SDK:
  - `ToolBuildPlan`
  - `ToolBuildContract`
  - `ToolValidationReport`
  - `ToolPlannerPort`
- Ajout des templates builder separes:
  - `tool-plan.system.md`
  - `tool-plan.user.md`
- Preservation volontaire de `final-prompt.*` pour le prompt systeme final de
  l'agent vocal.
- Ajout du domaine starter `builder/domain/tooling`:
  - contrats deterministes depuis le registry;
  - validation des handlers, schemas, secrets, knowledge store, KG et
    confirmations;
  - compilation des definitions tools serialisables.
- `compile-agent` refuse maintenant les selected tools invalides avant de
  composer le prompt vocal.
- Ajout des handlers runtime pour tools d'action:
  - `summary.create`
  - `handoff.create`
  - `task.schedule`
  - `event.emit`
- Ajout de `audit:tool-contracts`.
- UI builder enrichie avec statut de contrat tool sans melanger logique runtime
  et composants visuels.
- Kimi teacher/verifier accepte une sortie riche, temperature compatible, max
  tokens par defaut eleve, et fallback sans thinking si le raisonnement consomme
  tout le budget.

### Validation

- `pnpm typecheck:sdk` OK
- `pnpm typecheck:starters` OK
- `pnpm typecheck:examples` OK
- `pnpm audit:loc` OK
- `pnpm audit:imports` OK
- `pnpm audit:sdk-boundary` OK
- `pnpm audit:tool-contracts` OK
- `pnpm test:db` OK
- `pnpm test:knowledge-tool` OK
- `pnpm test:runtime-tool-call` OK
- `RTC_E2E_AUDIO_DURATION_MS=1200 pnpm test:rtc-e2e` OK
- `pnpm build` OK
- `pnpm pack:dry-run` OK

## refactor: carve agnostic voice agent sdk from copied runtime

Status: implemented locally
Date: 2026-05-25

### Intent

Construire une base SDK voix agnostique depuis la logique runtime existante:
multi-provider, sessions voix, media pipeline, interruptions/barge-in, audio
browser, Twilio voice/SMS et providers realtime.

Le metier applicatif ne reste pas dans le core. Il vit dans un pack exemple ou
dans un repo consommateur pilote par onboarding UI, tool creator et db creator.

### Journal

- `src` est maintenant la source canonique.
- Suppression du doublon physique `server/src/**`.
- Suppression des anciens dossiers applicatifs top-level: `server`, `client`,
  `shared`, `db-schema`.
- Nettoyage agressif de `src` pour ne garder que:
  - `src/sdk/**`
  - `src/server/**`
  - `src/client/browser/**`
  - `src/index.ts`
- Extraction serveur conservee sous `src/server`:
  - transports OpenAI, Gemini, Grok, cascaded, Twilio voice/SMS
  - sessions voice/audio/interruption/state
  - handlers browser media et barge-in
  - types provider/session/event/error
  - utils audio, RNNoise, AEC, AGC, ids, logger, SMS
- Extraction client browser sous `src/client/browser`:
  - `VoiceWebSocketClient`
  - `BrowserVoiceSessionClient`
  - worklets audio capture/playback
  - protocole browser voice sans UI produit
- Ajout d'une couche serveur browser voice reutilisable:
  - `createBrowserVoiceService`
  - bridge WebSocket browser -> media handler -> realtime session
- Ajout du starter reutilisable:
  - `starters/voip-rtc`
  - serveur Bun WebSocket
  - client React/Vite
  - wiring OpenAI Realtime via exports publics du package
- Pack metier exemple conserve hors core:
  - `examples/packs/wine-investment`
- `package.json` pointe vers `dist`, pas vers l'ancienne copie agent.
- Exports publics remplaces par:
  - `.`
  - `./sdk`
  - `./server`
  - `./server/adapters/fastify`
  - `./server/providers`
  - `./server/media`
  - `./client/browser`
- Dependances publiques reduites a `ws` et `@shiguredo/rnnoise-wasm`.
- Ajout d'un `StoreBuilder` et d'un `SafeRepository`:
  - descriptions d'entites store
  - policies tenant/user/global
  - operations autorisees
  - champs filtrables, triables, creables, modifiables
  - injection de scope avant appel adapter
- Ajout d'une allowlist `files` pour le package.
- Passage ESM en `NodeNext` avec imports internes `.js`, afin que les exports
  publies resolvent dans Node sans bundler.
- Ajout de `scripts/audit-core-imports.mjs` pour bloquer les imports/termes
  produit dans `src`.

### Validation

- `pnpm typecheck:sdk` OK
- `pnpm typecheck:examples` OK
- `pnpm audit:sdk-boundary` OK
- `pnpm audit:imports` OK
- `pnpm build` OK
- Import Node OK pour tous les exports publics.
- `pnpm pack --dry-run --json` exclut l'ancienne copie applicative.

### Remaining Scope

- Port VOIP complet au sprint suivant:
  - tenant resolver
  - secret resolver
  - provider factory
  - media bridge factory
  - tool registry adapter
  - prompt compiler
  - db adapter
- Brancher les adapters Fastify reels autour du runtime SDK nettoye.
- Transformer le pack exemple en demo executable.
