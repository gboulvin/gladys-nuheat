# NuHeat

Thermostats de plancher chauffant NuHeat Signature : consigne, mode, température. Les thermostats sont joints via le **cloud NuHeat** (compte MyNuHeat) : il n'y a pas d'accès local.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **NuHeat** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez :

- **E-mail** et **mot de passe MyNuHeat** : votre compte MyNuHeat (https://www.mynuheat.com) ;
- **Numéros de série des thermostats** : un ou plusieurs, séparés par des virgules ou des espaces (imprimés sur le thermostat, visibles dans l'application MyNuHeat) ;
- **Maintien temporaire** : heures pendant lesquelles une consigne réglée depuis Gladys est maintenue avant la reprise du programme (3 par défaut) ;
- **Intervalle de rafraîchissement** : fréquence de lecture du cloud (300 s par défaut, 60 s minimum).

Enregistrez, puis utilisez **Tester la connexion**. Le mot de passe n'est jamais journalisé.

## Utilisation

Dans l'onglet **Découverte**, lancez la recherche et ajoutez les thermostats. Chacun a quatre caractéristiques : la **température**, la **température de consigne** (pilotable), le **mode** (0 = suit le programme, 1 = maintien temporaire, 2 = maintien permanent, pilotable) et l'état de **chauffe**. Régler une consigne la maintient temporairement (ou en permanence si le thermostat est déjà en maintien permanent) ; passer le mode à 0 reprend le programme.

## Scènes et tableaux de bord

**Déclencheurs** : _Thermostat hors ligne_, _Chauffe démarrée ou arrêtée_ (filtrables par thermostat et changement).
**Actions** : _Régler la consigne_, _Reprendre le programme_, _Rafraîchir les thermostats_.
**Widget** _Thermostats_ : température, consigne, état de chauffe et mode de chaque thermostat, avec un bouton pour reprendre le programme.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-nuheat/issues).
