# Daly Pointage

Application React + TypeScript partagée entre Chrome (PWA) et Android (Capacitor). Une seule base de code et un seul module de calcul. Stockage Web IndexedDB via Dexie ; stockage Android SQLite via `@capacitor-community/sqlite`.

## Prérequis
- Node.js 20 ou 22 et npm
- Pour Android : Android Studio, Android SDK, JDK 17 ou 21 et un appareil/émulateur
- Pour la synchronisation multi-appareils : projet Supabase avec Auth activé

## Démarrer sur Chrome
```bash
npm install
npm run dev
```
Pour compiler la PWA : `npm run build`, puis `npm run preview`. La PWA peut être installée depuis Chrome via l'icône d'installation. Le Service Worker est généré par `vite-plugin-pwa` ; la première visite doit être faite en ligne pour mettre l'application en cache.

## Générer Android
```bash
npm install
npx cap add android       # une seule fois
npm run build
npx cap sync android
npx cap open android
```
Dans Android Studio : Build > Build Bundle(s) / APK(s) > Build APK(s). L'APK debug se trouve normalement dans `android/app/build/outputs/apk/debug/app-debug.apk`. Pour une APK de production, créer une signature via Build > Generate Signed Bundle / APK.

## Stockage et calculs
- Web : IndexedDB, base `DalyPointage`.
- Android : SQLite, base `daly_pointage`.
- Les deux adaptateurs exposent la même interface dans `src/database/storage.ts`.
- Les calculs sont centralisés dans `src/utils/calculations.ts` et les durées sont manipulées en minutes.
- La pause déjeuner est calculée comme l'union temporelle de la plage configurée et des pauses manuelles : les chevauchements ne sont pas déduits deux fois. Une présence partielle sur la plage entraîne une déduction partielle.
- Les jours sans pointage ne sont pas comptabilisés dans le cumul mensuel. Les cumuls sont isolés par mois civil. Une journée en cours est calculée à l'heure courante.
- Pour une journée traversant minuit, l'heure de fin est interprétée comme le lendemain si elle est antérieure ou égale à l'heure de début.

## Utilisateurs et administration
- Au premier lancement, l'application demande de créer le compte **administrateur**. Les pointages déjà présents sur l'appareil lui sont attribués.
- L'administrateur dispose du menu **Utilisateurs** : création (nom d'utilisateur + mot de passe), modification (nom, rôle, mot de passe), blocage / réactivation de l'accès et suppression (avec les pointages de l'utilisateur). Il reste toujours au moins un administrateur actif.
- Chaque utilisateur a ses propres pointages et paramètres ; la sauvegarde JSON et la synchronisation Supabase ne concernent que l'utilisateur connecté.
- Les mots de passe sont hachés (PBKDF2-SHA-256, sel aléatoire) et stockés localement (IndexedDB / SQLite). Il s'agit d'un contrôle d'accès local à l'appareil : une personne ayant un accès technique au navigateur ou au téléphone peut lire la base locale.

## Synchronisation Supabase
1. Créer un projet Supabase et activer Auth (par exemple e-mail/mot de passe).
2. Exécuter `supabase-schema.sql` dans SQL Editor.
3. Copier `.env.example` vers `.env` et renseigner `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`.
4. Créer un utilisateur via Supabase Auth. Dans Paramètres, créer un compte ou se connecter avec la même adresse e-mail sur chaque appareil.
5. Redémarrer Vite / reconstruire l'application après toute modification des variables `VITE_`.

Les politiques RLS limitent l'accès aux enregistrements de l'utilisateur authentifié. Le client inclut une connexion / inscription e-mail-mot de passe et utilise la session Supabase persistante. Ne jamais exposer la clé `service_role` dans l'application. Les données locales restent accessibles hors ligne ; les appareils ne partagent pas leurs données tant qu'une synchronisation réussie n'a pas eu lieu.

La stratégie de résolution est « dernière modification horodatée gagnante » par identifiant de pointage. Les suppressions sont des tombstones (`deletedAt`) synchronisés comme modifications, afin qu'un ancien appareil ne réintroduise pas simplement un enregistrement supprimé.

## Sauvegarde
- Export JSON : paramètres + tous les pointages, import restaurable sur l'autre appareil.
- Export CSV : lignes de pointage exploitables dans Excel / LibreOffice. Export Excel : classeur `.xlsx` via SheetJS.
- Les sauvegardes doivent être conservées dans un emplacement sûr ; elles peuvent contenir des informations personnelles sur les horaires.

## Tests
```bash
npm test
npm run build
```
Les tests couvrent les journées normales, courtes et longues, pauses multiples et chevauchement déjeuner, déjeuner partiel, passage minuit, journée en cours, cumul mensuel et jours sans pointage.

## Arborescence
```text
src/
  components/   composants réutilisables (à enrichir)
  pages/        écrans (rendus depuis App.tsx)
  services/     synchronisation et export
  database/     adaptateurs IndexedDB / SQLite
  hooks/        état et accès aux données
  types/        modèles TypeScript
  utils/        calculs et fonctions de temps
  styles/       styles globaux responsive
android/        généré par Capacitor avec `npx cap add android`
```

## Limites à finaliser avant diffusion
- Configurer Supabase Auth et brancher le parcours de connexion (le champ UUID de synchronisation est un mode technique de démonstration, pas un système d'identification utilisateur).
- Vérifier l'initialisation SQLite sur les appareils Android ciblés et générer l'APK signé dans Android Studio.
- Les notifications, l'édition complète d'une pause existante, l'export Excel `.xlsx` natif et la gestion avancée des conflits ne sont pas encore implémentés. Le CSV s'ouvre dans Excel.
- Pour un usage professionnel, faire valider les règles d'arrondi, les jours fériés, les fuseaux horaires et la politique de conservation des données.
"# daly-pointage" 
"# daly-pointage-v2" 
