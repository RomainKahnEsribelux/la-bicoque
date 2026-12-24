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

La navigation regroupe les pages sous « La maison », « Préparer son séjour »,
« Vie de la Bicoque » et « Mon compte », avec un accès direct à la réservation.
Les liens privés restent visibles uniquement selon le statut et les droits du compte.
Les trois pages de séjour (réservation, mes séjours et fiche pratique) proposent
une navigation commune ; leurs contrôles d'accès restent inchangés.

- `/` : présentation publique de la maison.
- `/a-propos` : redirection vers la page de la maison.
- `/contact` : présentation/informations pratiques ; aucun ancien
  contact n'est republié sans validation.
- `/activites` : public, carte ChasseOnWeb centrée sur Stavelot en premier,
  suivie des promenades/RAVeL et de la programmation officielle du cinéma Le Versailles.
  Le filtre de date initial est géré par ChasseOnWeb.
  Le cinéma bloque les iframes
  (`X-Frame-Options: SAMEORIGIN`) ; pas de proxy ni de copie des séances.
- `/inscription`, `/connexion`, `/auth/callback` : inscription avec confirmation de l'adresse e-mail avant accès membre.
- `/mot-de-passe-oublie`, `/nouveau-mot-de-passe` : récupération et définition
  du mot de passe, avec vérification de session côté Supabase.
- `/mes-sejours` : demandes personnelles, statuts, annulation et paiements.
- `/sejour-pratique` : fiche privée chargée en base, sans contenu familial dans le bundle.
  Les guides dont le slug est `avant`, `pendant` ou `depart`, ou commence par
  l'un de ces mots suivi de `-`, sont classés dans la rubrique correspondante ;
  les autres restent visibles dans « Autres informations pratiques ».
- `/profil` : nom et branche ; changement de branche réservé aux admins.
- `/reservation` : calendrier borné à six mois, demandes ouvertes/exclusives,
  effectifs estimés et suivi des approbations/confirmations.
- `/gestion` : réservé aux admins, priorités familiales, approbations, conflits,
  blocages, profils, tarif de virement et suivi des e-mails.
- `/histoires`, `/histoires/:slug` : récits publics et récits réservés aux membres
  approuvés ; les photos associées aux récits privés s'affichent dans une galerie
  et leurs documents restent consultables séparément. Les deux utilisent Storage privé.
- `/documents` : documents généraux privés, dont la convention d'indivision,
  accessibles aux comptes confirmés. Les archives de l'AG et des travaux restent
  dans leurs rubriques respectives. Les fichiers sont dans Storage privé.
- `/travaux` : informations visibles par les membres confirmés, publiées et modifiées
  par les administrateurs généraux ; photos privées. La liste de petits travaux et
  son formulaire sont masqués pour une réutilisation ultérieure.
- `/propositions` : assemblée générale, décompte, archives et dépôt d'idées pour l'AG, visibles par leur auteur et les
  administrateurs généraux uniquement ; aucun e-mail n'est envoyé.
  Ces deux pages nécessitent la migration `20261201100000_house_updates.sql`.
  La fonctionnalité de petits travaux mise de côté nécessite aussi
  `20261204110000_small_works.sql` et `20261204170000_work_idea_review.sql`.

Le récit « La Bicoque et l’architecte Paul Comblen » cite la notice du GAR de
l’Université de Liège. Ses images sont affichées depuis la source officielle avec
attribution ; elles ne sont pas copiées dans le bundle public.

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
Les responsables sont chargés via `get_branch_directory` pour les comptes confirmés.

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
migrations et ne configure pas SMTP.

Le formulaire de récupération de mot de passe est disponible dans l'interface.
La livraison des liens dépend de la configuration SMTP de Supabase Auth et de
l'autorisation de l'URL de redirection. Après installation de la migration
`20261214120000_email_confirmed_members.sql`, configurer Supabase Auth avec les
inscriptions par e-mail et **Confirm email** activés. Toute personne confirmant
son adresse accède aux espaces membres sans approbation manuelle ; les rôles
administrateur restent séparés. Les admins généraux voient tous les comptes dans Gestion.

Vérifier la livraison des messages de confirmation et récupération, les limites
du fournisseur et les URL de redirection avant d'ouvrir les inscriptions. Sans SMTP
personnalisé, Supabase limite l'envoi aux adresses de l'équipe du projet ; il faut
un SMTP adapté pour les autres utilisateurs. L'interface ne possède pas de
drapeau de build pour masquer cette fonction ; la configuration serveur Supabase
reste obligatoire. Les invitations sont enregistrées sans envoi et ne créent pas
elles-mêmes de compte.

Vérifier accueil, accès direct/actualisation des routes, inscription, confirmation
de l'e-mail, droits d'accès et réservations sur l'URL publique. Les nouveaux parcours ne sont
pas déclarés opérationnels en production par la seule réussite du build local.
