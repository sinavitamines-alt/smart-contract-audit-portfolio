# Known issues et hypothèses, par cible

Ce fichier évite de perdre du temps deux fois sur la même piste.
Une entrée par cible. On la remplit **avant** d'auditer, et on la met à jour **pendant**.

---

## Comment remplir

| Champ | Ce qu'on y met |
|---|---|
| Programme | nom + URL de la page du programme |
| Known issues | ce que le programme déclare explicitement non payable |
| Hors scope | ce que le programme exclut (rôles, dépendances, testnets) |
| Audits précédents | qui, quand, et si les findings sont corrigés |
| Plafonds | ex. « les contrats de staking sont plafonnés à High » |
| Hypothèses testées | la piste, le verdict, la preuve |

---

## GammaSwap (bounty Immunefi)

**Programme** : immunefi.com/bug-bounty/gammaswap · maj 4 déc. 2026

**Plafonds de sévérité**
- `GS`, `GSTimelockController` et les **contrats de staking** : au maximum **High**.

**Known issues déclarés (non payables)**
- Arbitrage de fenêtre de prêt basé sur le numéro de bloc Arbitrum
- Cap de yield à 250 %
- Drift de l'index de fees du CFMM

**Hors scope**
- Code forké d'Uniswap V2
- État stocké uniquement dans l'implémentation
- Déploiements testnet

**Audits précédents**
- Zellic ×4 et Halborn, **tous en 2023**. Aucun depuis.

**Hypothèses testées**

| Hypothèse | Verdict | Preuve |
|---|---|---|
| Manipulation des réserves pendant une liquidation | **tuée** | collatéral valorisé par l'invariant `sqrt(x·y)`, pas par un prix — `CPMMBaseStrategy.sol:88` |
| Flash swap dans le callback de liquidation | **tuée** | la paire est `lock`ée, le rebalance reverte |
| Sandwich sur le rebalance forcé | **tuée** | `minCollateral` borne le slippage à 0,15 % — `CPMMBaseRebalanceStrategy.sol:147` |
| Remboursement supérieur au collatéral | **tuée** | `payableInternalLiquidity` plafonné — `BaseLiquidationStrategy.sol:105` |
| Inflation ERC-4626 sur la famille Vault | **tuée** | `MIN_SHARES = 1e3` verrouillés au premier dépôt |
| Erreur d'arrondi share/asset | **tuée** | les 3 directions d'arrondi sont en faveur du protocole |
| Double comptage de rewards | **tuée** | portage GMX, `_updateRewards` avant chaque mutation |

---

## Polyester (competition Immunefi)

**Programme** : immunefi.com/audit-competition/audit-comp-polyester · fin 20 déc. 2026

**Particularités**
- **Pas de catégorie Low** : seuls C / H / M, plus Insights.
- Insights payés seulement si **aucun** bug valide n'est trouvé (15 % du pool).
- KYC non requis pour le paiement.

**Hors scope**
- Backend off-chain (relayer, validateurs, executor)
- `ZipperFactoryVault`, `ZipperFactorySubVault`, `SToken.sol`
- Tout finding sans effet sur dépôts, retraits, soldes zToken ou uAsset

**Audits précédents**
- Trail of Bits (avr. 2025, 3 Informational), Pashov (mai 2025, 7 Low) — sur une version antérieure
- 7 audits Trust Security entre juil. 2025 et sept. 2026

**Hypothèses testées** : voir `polyester/AUDIT_NOTES.md` (10 hypothèses, 0 finding).
