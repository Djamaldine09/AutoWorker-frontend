# Espace Standardiste

Tableau de bord React, TypeScript, Vite et Tailwind CSS pour une plateforme de gestion multi-boutiques.

## Démarrage

```bash
npm install
npm run dev
```

Vite sert l’interface sur `http://localhost:5173` et transmet les requêtes `/api/*` au backend NestJS sur `http://localhost:3000`, en retirant le préfixe `/api`. En dehors du mode développement, `VITE_API_URL` peut désigner l’origine du backend (avec ou sans suffixe `/api`).

Le backend doit être configuré avec MongoDB et `JWT_SECRET`. Pour accéder au premier compte super-administrateur, définissez également `SUPER_ADMIN_EMAIL` et `SUPER_ADMIN_PASSWORD` avant son premier démarrage. Consultez le [guide backend](../backend/README.md) pour les variables de configuration et les intégrations.

Pour Facebook Login, configurez `VITE_META_APP_ID` avec l’identifiant public de l’application Meta et `VITE_META_GRAPH_API_VERSION` avec la même version Graph que le backend (`META_GRAPH_API_VERSION`, défaut `v21.0`). Le secret Meta doit rester uniquement dans la configuration backend (`META_APP_SECRET`), jamais dans une variable `VITE_*`. Ajoutez le domaine frontend aux domaines autorisés de l’application Meta et configurez le callback webhook côté Meta vers `/webhook/meta`.

## Fonctionnalités

- Connexion JWT et activation des comptes à partir d’un lien d’invitation.
- Inscription publique d’un propriétaire avec création de sa boutique.
- Console super-admin : création, activation/suspension des boutiques, statistiques globales et état des intégrations.
- Espace propriétaire : création et suivi des commandes (statuts), création/modification des produits (nom, prix, stock et IDs de publications Meta) et gestion du stock, conversations, connexion Meta, paramètres de livraison/paiement, collaborateurs et facturation Stripe.
- Espaces collaborateurs limités par rôle : préparateur ou conseiller.

Les jetons d’accès sont conservés dans `sessionStorage` et supprimés à la déconnexion. Les autorisations et le périmètre boutique sont vérifiés par le backend; le frontend ne constitue pas une frontière de sécurité.

Le build de production se lance avec `npm run build`.
