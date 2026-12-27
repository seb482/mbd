# Suivi des réponses d'IA : fiche de conception

## Intention
Savoir, semaine après semaine, si les IA nomment Sebrioux quand un client potentiel
pose une question, et quoi faire pour être nommé plus souvent.

## Ce que ça fait
- Une dizaine de questions de clients, modifiables dans l'app.
- Chaque lundi matin, chaque question est posée à ChatGPT, Perplexity et au mode IA
  de Google (recherche web, réponses localisées au Canada).
- Pour chaque réponse : Sebrioux est-il nommé, sebrioux.com est-il cité, qui d'autre
  est nommé, quelles sources reviennent.
- Dans « Visibilité » : score par IA, évolution dans le temps, détail par question.
- Au plus 3 nouvelles actions par semaine dans la liste de recommandations,
  sans doublon avec les actions existantes.

## Pas inclus
Aucune modification automatique de sebrioux.com, pas de génération de pages,
pas d'audit technique du site (l'app en a déjà un).

## Contraintes
- App visée : la version en ligne sur claude.ai, pas la copie de ce dépôt (plus ancienne).
- Interrogation des IA par Composio (intermédiaire GetAnyAPI), plafond de 0,01 $ US
  par question, soit au plus 0,30 $ US pour 30 appels par semaine.
- Une IA en panne est notée « non mesurée », jamais « non nommé ».
- Aucun résultat dans ce dépôt public.

## Approches
- **A. Tâche planifiée hebdomadaire (choisie)** : automatique, historique régulier ;
  consomme un peu du forfait Claude.
- **B. Bouton dans l'app** : lancement à la demande ; appel de Composio depuis l'app non vérifié.
- **C. Clés API et petit serveur** : indépendant de Claude ; plus long et plus cher.

## Choix laissés à la construction
- Format des données (document séparé dans la collection `visibilite`, 26 semaines d'historique).
- Présentation du panneau, dans le style de l'app.

## À vérifier en premier
Un essai manuel complet avant de programmer la tâche : la session planifiée doit
pouvoir utiliser Composio et écrire dans la base de l'app.

## Révision (Composio payant écarté)
Aucune dépense : la méthode devient un combiné.
- **Recherche Claude**, chaque lundi : chaque question est cherchée telle quelle sur le web ;
  résultats dans `visibilite/ia_claude`.
- **ChatGPT, Perplexity, mode IA de Google** : réponses collées à la main dans l'app
  (fenêtre privée, sans connexion), détection automatique du nom et du site.
- Concurrents non extraits des réponses collées.
