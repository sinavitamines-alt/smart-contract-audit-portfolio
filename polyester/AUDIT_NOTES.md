# Audit notes - Immunefi Audit Comp | Polyester

Commit audite : 86c7854d74967dd4db5db672eb5b07cf963cd67d
Perimetre : Zipper bridge + FundingAccount (2 236 nSLOC, 19 fichiers)
Deadline contest : 20 decembre 2026
Environnement : Node 26.15.0, Yarn 1.22.22, Hardhat 2.26.3, Solidity 0.8.22

## Resume

8 hypotheses testees, 0 finding payable. Toutes les pistes explicitement
suggerees par le scope ont ete verifiees et se sont revelees correctement
gardees. Le code a subi 7 audits Trust Security (07/2025 -> 09/2026).

## Pistes du scope verifiees (lecture)

1. Allowed app touchant un autre uAsset
   - FundingAccount.appWithdrawToChain derive uAssetId depuis request.zToken,
     puis verifie l'allowlist. Pas de parametre uAssetId separable.
   - appFreeze / appUnfreeze utilisent le meme uAssetId que le modifier.
   - Verdict : garde.

2. ValidationBatchRouter / votes
   - Signature EIP-712 avec deadline signee, domaine (chainId, verifyingContract).
   - ZipperEndpoint.validateRequestByRouter : onlyRole(VALIDATION_ROUTER_ROLE),
     validators[validator], coherence reasonCode, et
     validatorApprovals[requestId][validator] == PENDING (dedup).
   - Verdict : garde.

3. Refund + mint d une meme requete de depot
   - Mint : onlyApprovedRequest (APPROVED) + executionStatus PENDING.
   - Refund : onlyRejectedRequest (REJECTED) + executionStatus PENDING.
   - rejectApprovedRequest est reserve aux retraits (InvalidRequestType).
   - Statut de validation immutable une fois finalise.
   - Verdict : exclusion mutuelle prouvee.

## PoC Hardhat executes (test/)

- poc1.test.js : credit uAsset du fee recipient
  Resultat : user 99, feeRecipient 0, pool 99, zTokens conserves. Pas de double credit.

- poc2.test.js : ledger interne vs solde reel
  Resultat : poolZBalances == zToken.balanceOf(FundingAccount) a chaque etape
  (apres flow, apres depot du fee, apres retrait utilisateur).
  poolUBalances == somme des accountUBalances.

- poc3.test.js : adresse de depot retiree
  Resultat : resolveAccount -> 0 apres retirement, createDepositAddress revert,
  reqDepositZTokens revert (InvalidAccount).

- poc4.test.js : double settlement du deposit fee
  Resultat : statut SETTLED, second appel renvoie (0, 0), aucun transfert.

## Remarques (non vulnerabilites, a documenter)

- RepeatCallGuard est par (msg.sender, bloc) et partage entre deposit et withdraw
  du FundingAccount : un utilisateur ne peut pas enchainer deposit puis withdraw
  dans le meme bloc. Design, mais a connaitre pour les integrateurs.

- retiredDepositAddresses est global par adresse (pas par chainId) : retirer une
  adresse sur une chaine la retire sur toutes. Coherent avec les familles
  d adresses EVM partagees.

- sweepFailedWithdrawFee : si _tryTransfer echoue, failedPayoutBalances est
  incrementee sans changer le statut. Un seul appel par requete via
  failWithdrawRequest (statut FAILED ensuite), donc pas de double comptage
  observable.

## Commandes de reproduction

    cd "C:\Users\senou\AppData\Local\Temp\opencode\polyester\audit-comp-polyester-86c7854d74967dd4db5db672eb5b07cf963cd67d"
    $env:PATH = "C:\Program Files\nodejs;$env:APPDATA\npm;" + $env:PATH
    yarn test
    yarn hardhat test test/poc1.test.js
    yarn hardhat test test/poc2.test.js
    yarn hardhat test test/poc3.test.js
    yarn hardhat test test/poc4.test.js

## Non couvert

- ZipperFactoryToken (13,8 Ko) en profondeur (creation de zToken, routage)
- DepositBatchRouter (3,6 Ko)
- GuardRegistry (4,8 Ko)
- ZipperFactoryVault / ZipperFactorySubVault (hors scope)
- Off-chain (relayer, validateurs, executor) : hors scope