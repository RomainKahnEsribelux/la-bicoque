# Supabase : base, comptes, contenus privés et automatisation

## Configuration publique du frontend

Dans `frontend/.env.local` pour le développement et les **variables de build**
Cloudflare pour la production :

```dotenv
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your-publishable-key
```

Les variables `VITE_` sont publiques. Ne jamais y mettre une clé secrète,
`service_role`, un mot de passe ou des coordonnées bancaires.

## Migrations : vérifier l'état réel avant toute exécution

Sauvegarder les données existantes et vérifier les tables/fonctions et l'historique
de migrations du projet. Les migrations s'exécutent **dans cet ordre** :

1. `20261016090000_booking_requests.sql` : base historique ;
2. `20261021100000_family_bookings.sql` : profils, admins, priorités familiales,
   partage, capacité de 30, J−21, tarifs et file d'e-mails ;
3. `20261021120000_family_content.sql` : articles/documents et Storage privé.

Ne pas relancer une migration déjà exécutée, ni modifier une migration historique
pour mettre à jour une base existante. Une ancienne version de la première
migration peut nécessiter une adaptation distincte après examen.
La nouvelle migration familiale est transactionnelle.

Utiliser la CLI Supabase liée au bon projet (`supabase db push`) si l'historique est
cohérent, ou le SQL Editor après contrôle explicite. Le push GitHub ne migre pas la base.

Le projet hébergé a reçu ces trois migrations via MCP, avec les versions serveur
`20261025220005` (`booking_requests`), `20261025220849` (`family_bookings`) et
`20261025220901` (`family_content`). Elles sont déjà installées : ne pas les
réexécuter. Avant tout futur `supabase db push`, réconcilier explicitement
l'historique distant avec les versions des fichiers locaux ci-dessus.

La migration locale `20261201100000_house_updates.sql`, à appliquer après les
migrations existantes et après vérification de l'historique distant, ajoute les
travaux et propositions d'AG. Les travaux sont visibles par les comptes confirmés
et modifiables par les admins généraux. Chaque proposition est visible par son
auteur et les admins généraux uniquement ; elle ne déclenche aucun e-mail. Un
push frontend ne crée pas ces tables. Vérifier la migration et les droits en
production avant de publier le frontend correspondant.

La migration `20261204110000_small_works.sql` ajoute une liste de petits travaux
lisible publiquement et modifiable uniquement par les admins généraux. Les
quatre exemples initiaux sont marqués fictifs. Les idées soumises depuis Travaux
sont privées : seuls leur auteur et les admins généraux les voient ; aucun e-mail
n'est envoyé. Cette migration est installée via MCP sous la version serveur
`20261204092909` (`small_works_and_private_ideas`).

La migration `20261204170000_work_idea_review.sql` ajoute un titre et un statut
aux propositions de petits travaux. Un admin général vérifie et peut modifier le
contenu avant publication ; la validation crée l'entrée publique et met à jour
son statut dans une même transaction. Les projets importants utilisent les
propositions privées de l'AG. Installée via MCP sous la version serveur
`20261204160612` (`work_idea_review`).

La migration `20261204130000_private_stories.sql` permet de réserver des récits
publiés aux membres confirmés en définissant `is_public = false`. Les récits
existants restent publics et la valeur par défaut reste `true` pour préserver
les imports existants : les nouveaux récits privés doivent donc explicitement
indiquer `false`. Les documents associés restent dans le bucket privé. La
migration est installée via MCP sous la version serveur `20261204102142`
(`private_stories`).

La migration historique `20261201120000_member_access_approval.sql` instaure
l'approbation manuelle. Elle est installée sur le projet hébergé via MCP sous
la version serveur `20261201153359` (`member_access_approval`).

La nouvelle migration `20261214120000_email_confirmed_members.sql` remplace ce
contrôle par la confirmation de l'adresse e-mail : elle ouvre l'accès membre aux
comptes confirmés existants et futurs, bloque les comptes non confirmés et donne
aux admins généraux la liste complète des comptes. Elle conserve les rôles existants.
Avant son application, vérifier l'historique distant et sauvegarder les données.
N'ouvrir les inscriptions qu'après configuration et validation réelle de **Confirm
email**, de l'envoi des e-mails et des redirections.

La migration `20261201170000_public_history.sql` rend lisibles sans compte les
articles dont `published_at` est renseigné. Les brouillons, documents et fichiers
Storage restent protégés. Elle est installée sur le projet hébergé via MCP sous la
version serveur `20261201161919` (`public_history`).

## Administrateurs et inscriptions

### Responsables de branche

La migration `20261029160000_branch_managers.sql` conserve `site_owners` pour
les deux admins généraux et ajoute trois places dans `branch_managers`.
Elle est installée sur le projet hébergé via MCP sous la version serveur
`20261029154421` (`branch_managers`) : ne pas la rejouer sans réconcilier l'historique.
`is_site_owner` ne change pas de sens ; `can_manage_bookings` contrôle les
opérations de réservation et la lecture de gestion pour les responsables.
Les RPC de nomination/remplacement/retrait vérifient les droits, le motif,
la branche, le titulaire attendu, les places disponibles et le dernier admin.
Elles utilisent le verrou de provisionnement `716204161` ; les opérations de
réservation conservent le verrou `716204162`.

Les admins généraux seuls gèrent les admins généraux et les branches des profils.
Les responsables peuvent gérer les trois places de responsable et les réservations
de toutes les branches. Ils n'ont ni droit d'écriture sur les archives, ni accès
aux e-mails en attente. Les anciennes fonctions d'invitation sont internes et
inaccessibles aux membres ; le wrapper contrôle les invitations admin et exige
un motif. Le retrait d'un admin retire son allowlist et annule l'invitation
correspondante pour éviter un reprovisionnement à la prochaine vérification.

`public_contacts` contient uniquement les coordonnées explicitement autorisées
pour publication. Le chargement de ces contacts est une opération DML privée ;
ne pas recopier une liste d'e-mails Auth dans cette table. L'annuaire des
responsables est une RPC réservée aux comptes confirmés, sans e-mail.

La migration `20261026190000_member_workflows.sql` ajoute les invitations
contrôlées, annulations, paiements totaux, journal et fiche pratique privée.
Elle est suivie de `20261026191000_invitation_capacity.sql`, qui verrouille
également la limite de deux admins pour les adresses déjà autorisées.
Sur le projet hébergé, ces migrations ont été appliquées via MCP sous les versions
`20261026173023` (`member_workflows`) et `20261026173758` (`invitation_capacity`).
Ne pas les rejouer sans réconcilier l'historique distant et les noms locaux.
Installer cette évolution avant de publier le frontend correspondant.
La migration ne contient aucun document privé et n'envoie aucun e-mail.
Charger la synthèse expurgée dans `practical_guides` via un accès SQL de confiance.
Ne pas ajouter les fichiers originaux ni les coordonnées historiques au dépôt.

Les invitations sont gérées dans Gestion, sans appel Auth admin depuis React.
Une invitation admin réserve un des deux emplacements et l'inscription avec cette
adresse provisionne les droits réservés. Un compte déjà existant reçoit ses droits
immédiatement. Annuler une invitation non acceptée libère sa réservation ;
La liste des membres permet aussi le retrait motivé d'un admin actif, sauf le dernier.
Après confirmation de son e-mail, tout nouveau compte accède aux espaces membres
sans approbation manuelle. Les admins généraux voient aussi les comptes non
confirmés dans Gestion. La confirmation ne confère pas de rôle admin ; celui-ci
reste une action séparée et auditée. Les accès privés sont refusés aux comptes
non confirmés par les règles serveur et RLS.

Les inscriptions ne doivent être ouvertes **qu'après** l'installation des
migrations de sécurité, dont `20261214120000_email_confirmed_members.sql`.
Dans Auth, activer les inscriptions par e-mail et **Confirm email**. Toute
personne capable de confirmer son adresse pourra accéder aux espaces membres.
Tester l'envoi aux destinataires prévus avant l'ouverture : sans SMTP personnalisé,
le service intégré Supabase n'envoie qu'aux adresses de l'équipe du projet ; un SMTP
adapté est nécessaire pour les autres utilisateurs.

Les comptes admins sont provisionnés par une liste autorisée serveur, jamais
par des métadonnées d'inscription. Les adresses réelles restent dans la base
privée, pas dans la migration du dépôt public. Configurer le premier compte
convenu, puis le second lorsqu'il sera connu, avec cette procédure :

```sql
-- Remplacer uniquement par l'adresse vérifiée de l'administrateur.
insert into public.admin_allowlist(email) values ('admin@example.com');
-- Si le compte est déjà confirmé, ce UPDATE déclenche le provisionnement.
update auth.users set email_confirmed_at=email_confirmed_at
where lower(email)='admin@example.com' and email_confirmed_at is not null;
```

Ne pas utiliser cette procédure pour un troisième admin. Aucun compte ni mot de
passe n'est créé par ces instructions. Les comptes existants complètent leur
profil sur `/profil`. Les changements de branche se font dans `/gestion`.

Dans Auth → URL Configuration :
- Site URL : `https://la-bicoque.romain-kahn.workers.dev` ;
- autoriser explicitement `https://la-bicoque.romain-kahn.workers.dev/auth/callback`
  et les URL locales nécessaires au développement.
- Dans Auth → Email Templates → Confirm signup, personnaliser le sujet et le
  contenu du message. Conserver un lien de confirmation vers l'étape du site,
  plutôt que le lien direct `{{ .ConfirmationURL }}` :
  `<a href="{{ .SiteURL }}/confirmer-adresse?token_hash={{ .TokenHash }}">Confirmer mon adresse</a>`.
  La page demande ensuite un clic explicite avant d'envoyer le jeton à Supabase.
  Cela évite que les scanners de liens des messageries consomment le lien de
  confirmation avant son ouverture par la personne.
- Le modèle de référence versionné est `supabase/templates/confirm-signup.html`,
  avec son sujet dans `supabase/config.toml`. Pour le projet hébergé, copier ces
  deux valeurs dans le tableau de bord Supabase.
- Le nom d'expéditeur dans Auth → Emails → SMTP Settings est `La Bicoque`.
- autoriser aussi `https://la-bicoque.romain-kahn.workers.dev/nouveau-mot-de-passe`
  et son équivalent local pour la récupération.

Un service d'envoi Auth fonctionnel est nécessaire pour confirmer les inscriptions
et récupérer les mots de passe. Après l'avoir configuré et testé avec les
destinataires prévus, tester la confirmation, la récupération et les URL de
redirection avant l'ouverture. Le formulaire de récupération est disponible dans
l'interface sans variable de build ; la livraison dépend de la configuration Auth
et du SMTP. Les invitations enregistrées ne sont pas des messages envoyés ; leur
livraison automatisée est une activation distincte.

## E-mails métier et tâches planifiées

### Confirmations automatiques seules (sans e-mail)

La migration `20261026170000_family_confirmation_cron.sql` installe `pg_cron`
et programme `family-confirmations` toutes les 15 minutes. Elle appelle
`public.process_family_bookings()` côté serveur, sans navigateur, Resend, Vault
ni Edge Function. Elle ne rend pas cette fonction accessible aux membres.

Seules les demandes approuvées sont traitées : priorité familiale de l'arrivée,
J−21 inclus pour les autres branches, dates disponibles et capacité par nuit.
Les échéances utilisent la date de Bruxelles. Les conflits ou paramètres manquants
restent à traiter dans Gestion. Le traitement prépare aussi les notifications et
rappels dans `email_outbox`, mais **n'envoie aucun e-mail**.

Cette migration est installée sur le projet hébergé via MCP sous la version
`20261026164315` (`family_confirmation_cron`). Ne pas la réexécuter avec une
autre version sans réconcilier l'historique distant et les fichiers locaux.

Contrôler le calendrier et les exécutions depuis le SQL Editor ou MCP :

```sql
select jobid, jobname, schedule, command, active
from cron.job where jobname = 'family-confirmations';

select d.runid, d.status, d.return_message, d.start_time, d.end_time
from cron.job_run_details d join cron.job j on j.jobid = d.jobid
where j.jobname = 'family-confirmations'
order by d.start_time desc limit 10;

-- Suspension (remplacer false par true pour reprendre).
select cron.alter_job(jobid, active := false)
from cron.job where jobname = 'family-confirmations';
```

### Livraison des e-mails (activation séparée, facultative)

Créer un compte Resend et vérifier un expéditeur autorisé. Configurer uniquement
dans les secrets **serveur** Supabase :

- `RESEND_API_KEY` ;
- `FAMILY_EMAIL_FROM` (expéditeur vérifié) ;
- `FAMILY_JOBS_SECRET` (valeur aléatoire forte, jamais une clé publique).

`SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` sont fournis à l'Edge Function par
Supabase. Ne pas les recopier dans le frontend ou le dépôt.

Déployer :

```powershell
supabase functions deploy family-jobs
```

La fonction utilise `verify_jwt=false` et vérifie elle-même **obligatoirement**
`Authorization: Bearer FAMILY_JOBS_SECRET`. Sans ce secret valide, elle renvoie 401.
Elle traite les confirmations et la file d'envoi ; seules les fonctions SQL
internes accordées au rôle serveur sont appelables par le service.

Dans Supabase Vault, créer `family_jobs_url` (URL HTTPS complète de l'Edge Function)
et `family_jobs_secret` (même valeur que `FAMILY_JOBS_SECRET`), sans les mettre dans
le chat ou Git. Vérifier les disponibilités/quotas Cron, Vault, pg_net et Edge Functions.
Exécuter ensuite [setup-family-cron.sql](./setup-family-cron.sql) pour programmer
uniquement la livraison des e-mails toutes les 15 minutes. Ne pas exécuter ce
script pour activer seulement J−21. Avant la livraison, vérifier les messages
déjà en attente : les reprises automatiques expirent après 23 heures.

Contrôler `cron.job_run_details`, les réponses pg_net, journaux Edge Functions et
la file `email_outbox` visible dans Gestion. Un job HTTP accepté n'est pas une
preuve de livraison. Tester une confirmation et un rappel réels avant d'annoncer
l'automatisation opérationnelle.

Les reprises se limitent à 8 tentatives dans une fenêtre de 23 h pour rester dans
la fenêtre d'idempotence du fournisseur. Après vérification de l'absence d'envoi
chez Resend, un admin peut réautoriser manuellement un message en échec/expiré.

## Réglages métier

Dans Gestion :
- priorité **Hélène pour juillet 2026–juin 2027**, puis configurer les périodes suivantes ;
- capacité fixée au maximum demandé de **30 personnes** ;
- tarif EUR par personne estimée et par nuit et instructions de virement ;
- validation du tarif des séjours confirmés avant qu'un tarif ait été défini.

Les données bancaires sont en base privée, jamais dans le code public.
Sans montant validé ou instructions, les rappels restent en attente.
Voir [les règles complètes](../docs/reservation.md).

## Archives

La migration crée `family_articles`, `family_documents` et le bucket privé
`family-archives`. Les récits dont `published_at` est renseigné sont lisibles par
tout le monde ; les brouillons restent réservés aux membres confirmés. Les documents
et Storage restent privés aux comptes confirmés, et les écritures sont réservées aux
admins. Des URL signées temporaires servent les fichiers. Conserver les textes et
fichiers familiaux privés hors du dépôt public.

L'inventaire autorisé est conservé dans l'espace privé de session, pas dans Git.
L'import d'occupations est bloqué jusqu'à réception et validation de l'export Excel.
Ne pas modifier ni supprimer les données de l'ancien site pendant la préparation.

L'utilitaire `scripts/import-family-content.mjs` valide un manifeste JSON et des
fichiers locaux avant toute écriture :

```powershell
# Validation seule, sans réseau ni secret :
node .\supabase\scripts\import-family-content.mjs 'C:\private-archives\manifest.json'
# Après configuration privée de SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY :
node .\supabase\scripts\import-family-content.mjs 'C:\private-archives\manifest.json' --apply
```

Exécuter depuis la racine, après restauration des dépendances frontend. Le
manifeste et ses médias doivent rester **hors du dépôt**. `--help` donne le schéma :
`articles` (slug, titre, texte brut, provenance) et `documents` (titre, fichier local,
provenance et article associé). L'import est rejouable par slug et chemin stable,
mais n'est pas une transaction unique entre base et Storage ; en cas d'échec,
inspecter le message et reprendre le même manifeste après correction.
Les anciens PDF, images et documents Office sont pris en charge ; les fichiers
HTML et les chemins sortant du dossier de manifeste sont refusés.
Pour afficher un document dans « Assemblée générale → Années précédentes »,
utiliser un chemin stable `documents/assemblees/<année>/<nom-de-fichier>` dans
le manifeste. Les mêmes contrôles d'accès aux archives privées s'appliquent.

## Validation locale

Depuis `frontend` :

```powershell
npm test
npm run build
npm run lint
```

Les tests utilisent PostgreSQL embarqué (PGlite) avec des schémas Auth/Storage de
test. Ils vérifient les migrations et règles SQL ; ils ne remplacent pas le test
multi-connexion sur PostgreSQL hébergé, les e-mails Resend, ni les politiques
Storage du service réel. Ne jamais utiliser des mots de passe réels dans les tests.
