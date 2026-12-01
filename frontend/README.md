# La Bicoque — frontend

React, TypeScript, Vite, Tailwind et Supabase Auth/Postgres/Storage.

## Développement

```powershell
# Depuis frontend, uniquement si le fichier n'existe pas :
Copy-Item .env.example .env.local
# Renseigner URL et clé publique Supabase en privé.
npm run dev
```

Restaurer les dépendances avec `npm ci` si nécessaire. Redémarrer Vite après
changement des variables. Ne jamais utiliser de clé secrète dans une variable `VITE_`.

## Parcours

- `/` : présentation publique de la maison.
- `/a-propos` : redirection vers la page de la maison.
- `/contact` : présentation/informations pratiques ; aucun ancien
  contact n'est republié sans validation.
- `/activites` : public, liens vers la programmation officielle du cinéma Le
  Versailles et les promenades/RAVeL de Stavelot. Le cinéma bloque les iframes
  (`X-Frame-Options: SAMEORIGIN`) ; pas de proxy ni de copie des séances.
- `/inscription`, `/connexion`, `/auth/callback` : inscription avec confirmation e-mail.
- `/mot-de-passe-oublie`, `/nouveau-mot-de-passe` : récupération et définition
  du mot de passe, avec vérification de session côté Supabase.
- `/mes-sejours` : demandes personnelles, statuts, annulation et paiements.
- `/sejour-pratique` : fiche privée chargée en base, sans contenu familial dans le bundle.
- `/profil` : nom et branche ; changement de branche réservé aux admins.
- `/reservation` : calendrier borné à six mois, demandes ouvertes/exclusives,
  effectifs estimés et suivi des approbations/confirmations.
- `/gestion` : réservé aux admins, priorités familiales, approbations, conflits,
  blocages, profils, tarif de virement et suivi des e-mails.
- `/histoires`, `/histoires/:slug`, `/documents` : archives privées après import,
  accessibles aux comptes à e-mail confirmé. Les fichiers sont dans Storage privé.
- `/travaux` : informations visibles par les membres vérifiés, publiées et modifiées
  par les administrateurs généraux.
- `/propositions` : assemblée générale, décompte, archives et dépôt d'idées pour l'AG, visibles par leur auteur et les
  administrateurs généraux uniquement ; aucun e-mail n'est envoyé.
  Ces deux pages nécessitent la migration `20261201100000_house_updates.sql`.

  ### Aperçu local des archives

  Quand le fichier privé `src/pages/ArchivePreview.local.tsx` existe, la route
  `/apercu-archives` présente une maquette locale des rubriques. Elle ne modifie
  ni les données Supabase ni les vraies pages membres. Le fichier est ignoré par
  Git et l'aperçu n'est pas inclus dans le build de production. Il n'exige pas de
  connexion : utiliser uniquement un serveur Vite lié à `127.0.0.1`, sans
  exposition au réseau, et vérifier les droits et consentements avant publication.

  Si `src/pages/AssemblyDocumentsPreview.local.tsx` existe, la rubrique « Années
  précédentes » de `/propositions` montre ces documents locaux à la place des
  archives Supabase. L'aperçu et les fichiers associés ne sont pas inclus dans le
  build de production. Les fichiers servis par Vite ne sont pas protégés par
  Supabase : garder le serveur sur `127.0.0.1`, sur une machine de confiance.

  Si `src/pages/StoriesPreview.local.tsx` existe, un récit sourcé apparaît aussi
  en aperçu sur `/histoires`. Il n'est pas inclus dans le build de production.

Gestion est aussi accessible aux responsables de branche via la capacité serveur
`can_manage_bookings`, sans étendre `is_site_owner` (admins généraux uniquement).
La liste des membres gère séparément les rôles cumulatifs ; les sections de
correction des profils et d'e-mails sont réservées aux admins généraux.
Contacts publics : `public_contacts`, alimenté par SQL de confiance avec les
coordonnées autorisées, jamais par une lecture publique des comptes Auth.
Les responsables sont chargés via `get_branch_directory` pour les sessions vérifiées.

La base et les fonctions serveur font autorité : masquer un bouton n'est pas une
autorisation. Voir [les règles de réservation](../docs/reservation.md) et
[la mise en service Supabase](../supabase/README.md).

## Validation

```powershell
npm test
npm run build
npm run lint
```

## Cloudflare Workers deployment

Projet Git connecté à `master`, Worker `la-bicoque` :

| Paramètre | Valeur |
|---|---|
| Root directory | `frontend` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Build variable `NODE_VERSION` | `24` |
| Build variable `VITE_SUPABASE_URL` | URL du projet Supabase |
| Build variable `VITE_SUPABASE_ANON_KEY` | Clé publishable ou anon |

`wrangler.jsonc` publie `dist` et configure le repli SPA. Ne pas publier les sources
ni committer `dist`. Les valeurs `VITE_` sont intégrées au build : les variables
d'exécution Worker ne les remplacent pas.

**Ordre de mise en service :** migrations/permissions Supabase, configuration Auth,
admins et jobs, validation, puis publication frontend. Un push n'applique pas les
migrations et ne configure pas Resend.

`VITE_AUTH_EMAILS_ENABLED` vaut `false` par défaut : les nouveaux envois de
confirmation d'inscription et de récupération sont bloqués dans l'interface,
avec un avertissement explicite. Les connexions existantes et les liens déjà
reçus restent utilisables. Passer à `true` **seulement après** configuration et
validation réelle du SMTP Supabase et des URL de redirection, puis reconstruire.
Ce drapeau public ne protège pas les API Auth : la configuration Auth serveur
reste obligatoire. Les invitations actuelles sont enregistrées sans envoi, même
avec ce drapeau ; elles fournissent le lien public d'inscription et réservent
les droits serveur, pas de lien d'authentification.

Vérifier accueil, accès direct/actualisation des routes, inscription, e-mail confirmé,
droits d'accès et réservations sur l'URL publique. Les nouveaux parcours ne sont
pas déclarés opérationnels en production par la seule réussite du build local.
