# Portfolio — Audit de smart contracts

Auditeur indépendant, spécialisé Solidity / DeFi.
Formation intensive par PoC : 18 challenges Damn Vulnerable DeFi v4 résolus,
puis un audit competition réel (Polyester, Immunefi) sur 2 236 nSLOC.

Contact : sinavitamines@gmail.com · @sinavitamines-alt

---

## 1. Compétences démontrées

| Domaine | Preuve |
|---|---|
| Manipulation d'oracle | spot Uniswap V2, TWAP Uniswap V3 sans historique, `get_virtual_price` Curve |
| Flash loans | Uniswap V2 (`swap` + callback), Uniswap V3 (`flash`), Aave V2/V3 |
| Proxies & upgrades | UUPS, collision de slot proxy/implémentation, `delegatecall` d'initialisation |
| Bas niveau EVM | CREATE2, ABI encoding non canonique, assembly |
| Mécanique DeFi | lending, marketplaces NFT, bridges L1/L2, gouvernance, timelocks |
| Reentrancy | classique, cross-contract, read-only reentrancy |
| Outils | Foundry (`forge`, `cast`, `vm.*`), Hardhat, forks mainnet |

---

## 2. Damn Vulnerable DeFi v4 — 18/18

Suite complète, tests officiels passants : 36/36 (`forge test`, 18 challenges x 2 tests).
Chaque solution est un PoC Foundry qui exploite la faille réelle.

| # | Challenge | Mécanisme d'exploit | Classe |
|---|---|---|---|
| 1 | Unstoppable | donation -> division par zéro -> DoS permanent | DoS |
| 2 | Naive Receiver | forwarder + multicall, absence d'authentification | Contrôle d'accès |
| 3 | Truster | appel arbitraire `target.call(data)` | Contrôle d'accès |
| 4 | Side Entrance | double comptage dépôt/remboursement | Logique comptable |
| 5 | The Rewarder | double-claim, absence de marquage | Logique comptable |
| 6 | Selfie | flash loan + gouvernance | Gouvernance |
| 7 | Compromised | clés privées fuies + oracle médian | Oracle |
| 8 | Puppet | prix spot Uniswap V2 | Oracle |
| 9 | Puppet V2 | idem + WETH/router | Oracle |
| 10 | Free Rider | `ownerOf` relu après transfert, `msg.value` global | Logique comptable |
| 11 | Backdoor | `setup()` + `delegatecall` -> module Safe | Proxy / init |
| 12 | Climber | vérification après exécution + auto-attribution de rôle | Timelock |
| 13 | Wallet Mining | collision de slot + adresse CREATE2 pré-financée | Proxy / CREATE2 |
| 14 | Shards | formules de remboursement asymétriques | Logique comptable |
| 15 | Withdrawal | operator contournant la preuve de Merkle | Bridge |
| 16 | ABI Smuggling | offset calldata non canonique | EVM / ABI |
| 17 | Puppet V3 | TWAP sans historique d'observations | Oracle |
| 18 | Curvy Puppet | read-only reentrancy sur `get_virtual_price` | Oracle / reentrancy |

PoC représentatifs :

- **Curvy Puppet** — `get_virtual_price()` lu pendant `remove_liquidity_imbalance`
  (l'ETH part avant la mise à jour des balances) : VP 1,0969 -> 4,148, liquidation
  de 3 positions saines en une transaction.
- **Puppet V3** — TWAP 10 min avec une seule observation vieille de 3 jours :
  `observe(now-600)` extrapole avec le tick courant. Un swap à la limite de prix +
  114 s suffisent pour emprunter 1 M DVT avec 0,143 WETH de collatéral.
- **ABI Smuggling** — calldata forgé : le contrôle de permission lit `calldataload(100)`
  alors que Solidity décode `actionData` via l'offset du head (0xa0).

---

## 3. Audit competition — Polyester (Immunefi, déc. 2026)

**Périmètre** : bridge Zipper + FundingAccount, 2 236 nSLOC, 19 fichiers,
commit `86c7854d`. Code déjà audité par Trail of Bits (2025) et Pashov (2025).

**Travail** : 10 hypothèses, 4 PoC Hardhat, 3 insights rédigés.
**Résultat** : 0 Critical / High / Medium.

### Hypothèses écartées (avec preuve)

| Hypothèse | Verdict |
|---|---|
| App autorisée touchant un uAsset non autorisé | gardé (`onlyAllowedApp(uAssetId)`) |
| Double comptage de vote validateur | gardé (EIP-712 + dedup `(requestId, validator)`) |
| Requête de dépôt remboursée ET mintée | exclusion mutuelle prouvée |
| Double settlement du fee de dépôt | statut `SETTLED`, second appel -> `(0, 0)` |
| Ledger vs solde réel | `poolZBalances == balanceOf`, `poolUBalances == somme comptes` |
| Adresse de dépôt retirée | `resolveAccount -> 0`, création et requête revert |
| Fee de retrait réglé deux fois | un seul chemin par statut d'exécution |
| Snapshot de fee de dépôt modifiable | figé à la création, `zAmount > fee` enforce |
| Mint direct sans dépôt finalisé | `onlyRole(MINT_TOKEN_ROLE)` |
| `createZToken` avec signature forgée | EIP-712 complet + fenêtre 15 min + rôle |

### Insights rédigés

1. **Allowlist externe bloquant les retraits locaux** — `FundingAccount._withdraw` (l. 329).
2. **Garde anti-répétition contournable** — `nonRepeat` absent de `withdrawTo`/`withdrawFrom`.
3. **Allowance résiduelle après routage de mint** — `ZipperFactoryToken._tryMintToRouteReceiver`.

---

## 4. Méthode

1. Lire la liste d'impacts du scope avant le code.
2. Cartographier les invariants (un bug = une violation d'invariant).
3. Timebox 45 min par hypothèse.
4. PoC avant toute affirmation.
5. Rapport : localisation (`fichier:ligne`), preuve, impact, scénario, correctif.

---
## Reproduire les tests

Les 18 fichiers de `dvdefi/` sont les tests officiels de Damn Vulnerable DeFi v4,
patchés avec la solution. Ils s'exécutent dans le dépôt du challenge :

```bash
git clone --recurse-submodules https://github.com/theredguild/damn-vulnerable-defi.git
cd damn-vulnerable-defi
cp -r <ce-dépôt>/dvdefi/* test/
forge test --match-path "test/puppet/*" -vv
```

Prérequis : Foundry. Deux challenges (`puppet-v3`, `curvy-puppet`) tournent sur un fork
mainnet et demandent `MAINNET_FORKING_URL` dans un `.env`.

## 5. Limites assumées

- Pas encore d'audit de production signé.
- Périmètre actuel : Solidity / EVM. Pas de Rust, Cairo, Go, ni ZK.
- Certains PoC utilisent des cheatcodes (`vm.deal`) pour simuler le capital de flash loan.

---

## 6. Structure du dépôt

```
/dvdefi/              18 tests Foundry patchés (un dossier par challenge)
/polyester/           AUDIT_NOTES.md + 4 PoC Hardhat
/PLAYBOOK.md          12 familles de vulnérabilités + protocole de session
/FINDING_TEMPLATE.md  modèle de rapport prêt à remplir
/KNOWN_ISSUES.md      known issues et hypothèses par cible
/README.md            ce document
/README.md       ce document
```
