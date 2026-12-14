# Playbook de détection — 12 familles de vulnérabilités

Chaque entrée : **signal** (ce qu'on cherche dans le code), **question** (ce qu'on se pose),
**référence** (le challenge DVDeFi qui l'a enseignée).

---

## 1. Prix spot utilisé comme oracle

**Signal** : `getReserves()`, `slot0()`, `balanceOf(pair)`, `token0()/token1()` dans un calcul de valeur.
**Question** : cette valeur est-elle lue dans la même transaction qu'un swap ? Y a-t-il un TWAP ?
**Réf** : Puppet, Puppet V2, Puppet V3.

## 2. TWAP sans historique

**Signal** : `observe()`, `consult()`, `get_virtual_price()`, `price_oracle()`.
**Question** : quelle est l'ancienneté de la **plus ancienne** observation ? Le pool vient-il d'être créé ?
Si l'historique est vide, la « moyenne » vaut le prix spot.
**Réf** : Puppet V3.

## 3. Read-only reentrancy

**Signal** : une fonction `view` lue par un autre protocole pendant que le premier est au milieu d'une écriture.
**Question** : le protocole externe appelle-t-il `get_virtual_price()` / `totalAssets()` / un getter d'état
alors que l'émetteur est en cours de mise à jour ?
**Réf** : Curvy Puppet.

## 4. État relu après modification

**Signal** : deux appels identiques (`ownerOf`, `balanceOf`, `getReserves`) séparés par un transfert.
**Question** : la deuxième lecture porte-t-elle encore sur la même entité ?
**Réf** : Free Rider (`ownerOf` relu après `safeTransferFrom`).

## 5. Asymétrie dépôt / remboursement

**Signal** : deux formules distinctes pour « ce qu'on paie » et « ce qu'on nous rend ».
**Question** : `refund(x) <= paid(x)` pour tout `x` ? Les deux utilisent-elles la même unité
(prix vs taux vs part) ? Les arrondis vont-ils dans le même sens ?
**Réf** : Shards, Side Entrance, The Rewarder.

## 6. Vérification après l'action

**Signal** : une boucle d'appels externes **suivie** d'un `require` / `if (...) revert`.
**Question** : l'autorisation est-elle vérifiée avant ou après l'effet de bord ?
**Réf** : Climber (timelock qui exécute puis vérifie).

## 7. Collision de slot proxy / implémentation

**Signal** : une variable déclarée à la racine d'un proxy **et** à la racine de l'implémentation.
**Question** : le proxy écrit-il dans un slot que l'implémentation lit sous un autre nom ?
Le flag d'initialisation est-il dans un slot « normal » ?
**Réf** : Wallet Mining.

## 8. Delegatecall vers une adresse contrôlée

**Signal** : `delegatecall`, `setup(to, data)`, `execute(target, data)`, `multicall`.
**Question** : qui choisit la cible ? Le code s'exécute-t-il dans le contexte du contrat ?
**Réf** : Backdoor, Truster, Selfie.

## 9. Offset calldata non canonique

**Signal** : `calldataload(<offset en dur>)` pour prendre une décision, alors que le paramètre
`bytes` est décodé via l'offset du head.
**Question** : la valeur lue pour autoriser est-elle **la même** que celle exécutée ?
**Réf** : ABI Smuggling.

## 10. Adresse pré-financée / CREATE2

**Signal** : `CREATE2`, `computeCreate2Address`, des fonds envoyés à une adresse avant déploiement.
**Question** : qui peut déployer là ? Le premier déployeur contrôle-t-il l'état initial ?
**Réf** : Wallet Mining.

## 11. Privilège qui contourne une preuve

**Signal** : `hasRole`, `onlyOwner` combinés à un `if (!isOperator) { verify }`.
**Question** : que se passe-t-il si ce rôle est compromis ? Une seule clé suffit-elle à vider le protocole ?
**Réf** : Withdrawal (operator sans preuve de Merkle).

## 12. `msg.value` global vs boucle

**Signal** : `require(msg.value >= price)` dans une fonction appelée en boucle.
**Question** : le montant est-il vérifié **par itération** ou une seule fois pour tout le lot ?
**Réf** : Free Rider.

---

## Protocole de session

1. **15 min** — lire la liste d'impacts du scope. Elle définit ce qui est payable.
2. **30 min** — cartographier les invariants : `solde interne == solde réel`, `Σ comptes == total`, etc.
3. **45 min max par hypothèse.** Au-delà, on confirme que le code est bon.
4. **PoC avant d'affirmer.** Pas de finding sans transaction.
5. **Rapport** : `fichier:ligne`, preuve, impact, scénario, correctif.
